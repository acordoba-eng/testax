# ═══════════════════════════════════════════════════════════════════════════════
# ECS Fargate Infrastructure — front-review-perfiles
# ═══════════════════════════════════════════════════════════════════════════════
#
# Este template usa módulos de:
# https://gitlab.com/panamericanenergy/tm/aws/
#
# Módulo ecs-cluster crea:
#   - ECS Cluster con Container Insights
#   - Capacity Providers (FARGATE + FARGATE_SPOT)
#   - CloudMap Service Discovery (namespace privado)
#   - SSM Parameter Store (opcional)
#
# Módulo ecs-fargate crea:
#   - ECR Repository con lifecycle policy
#   - ECS Service + Task Definition
#   - Application Load Balancer + Target Group + Listener
#   - Security Groups (ALB + ECS Service)
#   - IAM Roles (Execution + Task)
#   - CloudWatch Log Group
#   - S3 Bucket para logs del ALB
#
# ═══════════════════════════════════════════════════════════════════════════════

# ═══════════════════════════════════════════════════════════════════════════════
# Locals - Sanitización de nombres para recursos AWS
# ═══════════════════════════════════════════════════════════════════════════════
locals {
  sanitized_app_name  = replace(var.app_name, "_", "-")
  ecr_repository_name = lower(var.ecr_repository_prefix != "" ? "${var.ecr_repository_prefix}/${var.app_name}" : var.app_name)
}

# ═══════════════════════════════════════════════════════════════════════════════
# Data source para obtener commit SHA actual o último SHA en ECR
# ═══════════════════════════════════════════════════════════════════════════════
data "external" "git_commit_sha" {
  count   = var.image_tag == null ? 1 : 0
  program = ["bash", "-c", <<-EOF
    if git rev-parse --short HEAD 2>/dev/null | head -c 8 | tr -d '\n' > /tmp/sha.txt && [ -s /tmp/sha.txt ]; then
      SHA=$(cat /tmp/sha.txt)
      echo "{\"sha\": \"$SHA\", \"source\": \"git\"}"
    else
      REPO_NAME="${local.sanitized_app_name}"
      LATEST_SHA=$(aws ecr describe-images --repository-name "$REPO_NAME" \
        --query 'sort_by(imageDetails,&imagePushedAt)[-1].imageTags[0]' \
        --output text 2>/dev/null || echo "")
      if [ -n "$LATEST_SHA" ] && [ "$LATEST_SHA" != "None" ] && [ "$LATEST_SHA" != "null" ]; then
        echo "{\"sha\": \"$LATEST_SHA\", \"source\": \"ecr\"}"
      else
        echo "ERROR: No se pudo obtener SHA de git ni de ECR. Repositorio: $REPO_NAME" >&2
        exit 1
      fi
    fi
EOF
  ]
}

# ═══════════════════════════════════════════════════════════════════════════════
# Data source para auto-discovery de subnets
# ═══════════════════════════════════════════════════════════════════════════════

data "aws_subnets" "private_by_tag" {
  count = length(var.private_subnet_ids) == 0 ? 1 : 0
  filter {
    name   = "vpc-id"
    values = [var.vpc_id]
  }
  tags = { Type = "Private" }
}

data "aws_subnets" "private_by_name" {
  count = length(var.private_subnet_ids) == 0 ? 1 : 0
  filter {
    name   = "vpc-id"
    values = [var.vpc_id]
  }
  filter {
    name   = "tag:Name"
    values = ["*private*", "*Private*", "*PRIVATE*"]
  }
}

data "aws_subnets" "public_by_tag" {
  count = length(var.private_subnet_ids) == 0 ? 1 : 0
  filter {
    name   = "vpc-id"
    values = [var.vpc_id]
  }
  tags = { Type = "Public" }
}

data "aws_subnets" "public_by_name" {
  count = length(var.private_subnet_ids) == 0 ? 1 : 0
  filter {
    name   = "vpc-id"
    values = [var.vpc_id]
  }
  filter {
    name   = "tag:Name"
    values = ["*public*", "*Public*", "*PUBLIC*"]
  }
}

locals {
  actual_image_tag = var.image_tag != null ? var.image_tag : data.external.git_commit_sha[0].result.sha

  auto_discovered_private = distinct(concat(
    length(data.aws_subnets.private_by_tag) > 0 ? data.aws_subnets.private_by_tag[0].ids : [],
    length(data.aws_subnets.private_by_name) > 0 ? data.aws_subnets.private_by_name[0].ids : []
  ))
  auto_discovered_public = distinct(concat(
    length(data.aws_subnets.public_by_tag) > 0 ? data.aws_subnets.public_by_tag[0].ids : [],
    length(data.aws_subnets.public_by_name) > 0 ? data.aws_subnets.public_by_name[0].ids : []
  ))

  discovered_private_subnets = length(var.private_subnet_ids) > 0 ? var.private_subnet_ids : local.auto_discovered_private
  discovered_public_subnets  = local.auto_discovered_public
}

# ═══════════════════════════════════════════════════════════════════════════════
# Data sources para ALB existente (cuando create_alb = false)
# ═══════════════════════════════════════════════════════════════════════════════
data "aws_lb" "existing_alb" {
  count = var.create_alb ? 0 : 1
  arn   = var.existing_alb_arn
}

data "aws_lb_listener" "existing_https_listener" {
  count             = var.create_alb ? 0 : 1
  load_balancer_arn = data.aws_lb.existing_alb[0].arn
  port              = 443
}

data "external" "existing_max_priority" {
  count   = var.create_alb ? 0 : 1
  program = ["bash", "-c", <<-EOF
    LISTENER_ARN="${data.aws_lb_listener.existing_https_listener[0].arn}"
    if ! RULES=$(aws elbv2 describe-rules \
      --listener-arn "$LISTENER_ARN" \
      --region "$AWS_DEFAULT_REGION" \
      --query 'Rules[?Priority != `"default"`].Priority' \
      --output text 2>/dev/null); then
      ERROR=$(aws elbv2 describe-rules --listener-arn "$LISTENER_ARN" --region "$AWS_DEFAULT_REGION" 2>&1 || true)
      echo "ERROR: No se pudo consultar reglas del listener $LISTENER_ARN: $ERROR" >&2
      exit 1
    fi
    MAX=0
    if [ -n "$RULES" ]; then
      MAX=$(echo "$RULES" | tr '\t' '\n' | grep -E '^[0-9]+$' | sort -n | tail -1)
      if [ -z "$MAX" ]; then MAX=0; fi
    fi
    echo "{\"max_priority\": \"$MAX\"}"
EOF
  ]
}

locals {
  max_existing_priority = var.create_alb ? 0 : tonumber(data.external.existing_max_priority[0].result.max_priority)
  next_priority         = local.max_existing_priority < 100 ? 100 : local.max_existing_priority + 10

  actual_alb_rule_priority = var.create_alb ? null : (
    var.alb_rule_priority != null ? var.alb_rule_priority : local.next_priority
  )

  dynamic_port = var.auto_assign_port && var.container_port == 0 ? (
    8000 + ((length(var.app_name) * 100 + sum([for i, char in split("", var.app_name) : i])) % 1000)
  ) : var.container_port

  actual_container_port = local.dynamic_port
}

# ═══════════════════════════════════════════════════════════════════════════════
# ECS Cluster
# ═══════════════════════════════════════════════════════════════════════════════
module "ecs_cluster" {
  count  = var.create_ecs_cluster ? 1 : 0
  source = "git::https://gitlab.com/panamericanenergy/tm/aws/ecs-cluster.git?ref=main"

  ecs_cluster_name = var.ecs_cluster_name
  vpc_id           = var.vpc_id
  tags             = var.common_tags
}

data "aws_ecs_cluster" "existing" {
  count        = var.create_ecs_cluster ? 0 : 1
  cluster_name = var.existing_ecs_cluster_name
}

# ═══════════════════════════════════════════════════════════════════════════════
# S3 Bucket para logs del ALB (solo si creamos ALB nuevo)
# ═══════════════════════════════════════════════════════════════════════════════
resource "aws_s3_bucket" "alb_logs" {
  count         = var.create_alb ? 1 : 0
  bucket        = "${var.app_name}-${var.environment}-alb-logs"
  force_destroy = true
  tags          = var.common_tags
}

resource "aws_s3_bucket_lifecycle_configuration" "alb_logs" {
  count  = var.create_alb ? 1 : 0
  bucket = aws_s3_bucket.alb_logs[0].id
  rule {
    id     = "delete-old-logs"
    status = "Enabled"
    filter {}
    expiration { days = 30 }
  }
}

resource "aws_s3_bucket_public_access_block" "alb_logs" {
  count  = var.create_alb ? 1 : 0
  bucket = aws_s3_bucket.alb_logs[0].id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_policy" "alb_logs" {
  count  = var.create_alb ? 1 : 0
  bucket = aws_s3_bucket.alb_logs[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AWSLogDeliveryWrite"
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::507241528517:root" }
        Action    = "s3:PutObject"
        Resource  = "${aws_s3_bucket.alb_logs[0].arn}/*"
      },
      {
        Sid       = "AWSLogDeliveryAclCheck"
        Effect    = "Allow"
        Principal = { Service = "elasticloadbalancing.amazonaws.com" }
        Action    = "s3:GetBucketAcl"
        Resource  = aws_s3_bucket.alb_logs[0].arn
      }
    ]
  })
}

# ═══════════════════════════════════════════════════════════════════════════════
# Módulo completo de ECS Fargate (solo si create_alb = true)
# ═══════════════════════════════════════════════════════════════════════════════
module "ecs_fargate_service" {
  count  = var.create_alb ? 1 : 0
  source = "git::https://gitlab.com/panamericanenergy/tm/aws/ecs-fargate.git?ref=v1.0.15"

  vpc_id          = var.vpc_id
  ecs_subnet_type = "private"
  lb_subnet_type  = "public"
  internal        = false

  cluster_name               = var.ecs_cluster_name
  gitlab_src_repository_name = var.app_name
  desired_count              = var.desired_count
  ecs_cpu                    = var.ecs_task_cpu
  ecs_memory                 = var.ecs_task_memory
  launch_type                = "FARGATE"
  propagate_tags             = "SERVICE"
  image_tag                  = local.actual_image_tag

  lb_container_port    = local.actual_container_port
  healthcheck_path     = var.health_check_path
  domain_name          = var.domain_name != "" ? var.domain_name : ""
  alb_logs_bucket_name = aws_s3_bucket.alb_logs[0].bucket
  app_protocol         = "HTTP"

  jsonPolicy            = "${path.module}/policies/task-policy.json"
  log_retention_in_days = 30
  tags                  = var.common_tags
}

# ═══════════════════════════════════════════════════════════════════════════════
# Recursos para ALB compartido (solo si create_alb = false)
# ═══════════════════════════════════════════════════════════════════════════════

resource "aws_ecr_repository" "app_ecr" {
  count                = var.create_ecr_repository ? 1 : 0
  name                 = local.ecr_repository_name
  image_tag_mutability = "MUTABLE"
  image_scanning_configuration { scan_on_push = true }
  tags = var.common_tags
}

resource "aws_ecr_lifecycle_policy" "app_ecr_lifecycle" {
  count      = var.create_ecr_repository ? 1 : 0
  repository = aws_ecr_repository.app_ecr[0].name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep only last 8 images"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 8 }
      action       = { type = "expire" }
    }]
  })
}

data "aws_ecr_repository" "existing_ecr" {
  count = var.create_ecr_repository ? 0 : 1
  name  = var.existing_ecr_repository_name
}

# Target Group
resource "aws_lb_target_group" "shared_alb_target_group" {
  count       = var.create_alb ? 0 : 1
  name        = "${var.app_name}-tg"
  port        = local.actual_container_port
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = var.vpc_id

  health_check {
    path                = var.health_check_path
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 5
    protocol            = "HTTP"
    port                = local.actual_container_port
  }

  tags = var.common_tags
}

# ALB Listener Rule con Cognito
resource "aws_lb_listener_rule" "shared_alb_rule" {
  count        = var.create_alb ? 0 : 1
  listener_arn = data.aws_lb_listener.existing_https_listener[0].arn
  priority     = local.actual_alb_rule_priority

  dynamic "action" {
    for_each = var.alb_auth_cognito_enabled ? [1] : []
    content {
      order = 1
      type  = "authenticate-cognito"
      authenticate_cognito {
        user_pool_arn              = var.cognito_user_pool_arn
        user_pool_client_id        = var.cognito_user_pool_client_id
        user_pool_domain           = var.cognito_user_pool_domain
        session_cookie_name        = var.cognito_session_cookie_name
        session_timeout            = var.cognito_session_timeout
        on_unauthenticated_request = "authenticate"
        scope                      = var.cognito_scope
      }
    }
  }

  action {
    order = var.alb_auth_cognito_enabled ? 2 : 1
    type  = "forward"
    forward {
      target_group {
        arn    = aws_lb_target_group.shared_alb_target_group[0].arn
        weight = 1
      }
    }
  }

  condition {
    path_pattern {
      values = [var.base_url_path, "${var.base_url_path}/*"]
    }
  }

  tags = var.common_tags

  lifecycle {
    ignore_changes = [priority]
  }
}

# CloudWatch Log Group
resource "aws_cloudwatch_log_group" "shared_alb_logs" {
  count             = var.create_alb ? 0 : 1
  name              = lower("ecs/cluster/${var.ecs_cluster_name}/service/${var.app_name}")
  retention_in_days = 30
  skip_destroy      = false
  tags              = var.common_tags
}

# IAM Roles
data "aws_iam_policy_document" "shared_alb_task_assume_role_policy" {
  count = var.create_alb ? 0 : 1
  statement {
    actions = ["sts:AssumeRole"]
    effect  = "Allow"
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "shared_alb_execution_role" {
  count              = var.create_alb ? 0 : 1
  name               = "${var.app_name}-execution-role"
  assume_role_policy = data.aws_iam_policy_document.shared_alb_task_assume_role_policy[0].json
  tags               = var.common_tags
}

resource "aws_iam_role_policy" "shared_alb_execution_role_policy" {
  count = var.create_alb ? 0 : 1
  name  = "${var.app_name}-execution-role-policy"
  role  = aws_iam_role.shared_alb_execution_role[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = ["${aws_cloudwatch_log_group.shared_alb_logs[0].arn}", "${aws_cloudwatch_log_group.shared_alb_logs[0].arn}:*"]
      },
      {
        Effect   = "Allow"
        Action   = ["ecr:GetDownloadUrlForLayer", "ecr:BatchGetImage", "ecr:BatchCheckLayerAvailability"]
        Resource = var.create_ecr_repository ? aws_ecr_repository.app_ecr[0].arn : data.aws_ecr_repository.existing_ecr[0].arn
      },
      {
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = ["secretsmanager:GetSecretValue", "secretsmanager:ListSecrets"]
        Resource = ["arn:aws:secretsmanager:sa-east-1:${var.aws_account_id}:secret:*"]
      }
    ]
  })
}

resource "aws_iam_role" "shared_alb_task_role" {
  count              = var.create_alb ? 0 : 1
  name               = "${var.app_name}-task-role"
  assume_role_policy = data.aws_iam_policy_document.shared_alb_task_assume_role_policy[0].json
  tags               = var.common_tags
}

resource "aws_iam_role_policy" "shared_alb_task_role_policy" {
  count  = var.create_alb ? 0 : 1
  name   = "${var.app_name}-task-policy"
  role   = aws_iam_role.shared_alb_task_role[0].id
  policy = file("${path.module}/policies/task-policy.json")
}

# Security Groups
resource "aws_security_group" "shared_alb_service_sg" {
  count       = var.create_alb ? 0 : 1
  name        = "${var.app_name}-service-sg"
  description = "${var.app_name} Task Security Group"
  vpc_id      = var.vpc_id
  lifecycle { create_before_destroy = true }
  tags = var.common_tags
}

resource "aws_security_group_rule" "shared_alb_service_ingress" {
  count                    = var.create_alb ? 0 : 1
  type                     = "ingress"
  from_port                = local.actual_container_port
  to_port                  = local.actual_container_port
  protocol                 = "tcp"
  description              = "Allow traffic from existing Load Balancer"
  source_security_group_id = tolist(data.aws_lb.existing_alb[0].security_groups)[0]
  security_group_id        = aws_security_group.shared_alb_service_sg[0].id
}

resource "aws_security_group_rule" "existing_alb_to_service_egress" {
  count                    = var.create_alb ? 0 : 1
  type                     = "egress"
  from_port                = local.actual_container_port
  to_port                  = local.actual_container_port
  protocol                 = "tcp"
  description              = "Allow health checks to ${var.app_name}"
  source_security_group_id = aws_security_group.shared_alb_service_sg[0].id
  security_group_id        = tolist(data.aws_lb.existing_alb[0].security_groups)[0]
}

resource "aws_security_group_rule" "shared_alb_service_egress" {
  count             = var.create_alb ? 0 : 1
  type              = "egress"
  from_port         = 443
  to_port           = 443
  protocol          = "tcp"
  description       = "Required for pull ECR Public Images"
  cidr_blocks       = ["0.0.0.0/0"]
  security_group_id = aws_security_group.shared_alb_service_sg[0].id
}

# Task Definition — Node.js (Sprint Review + API comentarios)
resource "aws_ecs_task_definition" "shared_alb_task" {
  count                    = var.create_alb ? 0 : 1
  family                   = "${var.app_name}-task"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.ecs_task_cpu
  memory                   = var.ecs_task_memory
  execution_role_arn       = aws_iam_role.shared_alb_execution_role[0].arn
  task_role_arn            = aws_iam_role.shared_alb_task_role[0].arn

  container_definitions = jsonencode([
    {
      name      = var.app_name
      image     = var.create_ecr_repository ? "${aws_ecr_repository.app_ecr[0].repository_url}:${local.actual_image_tag}" : "${data.aws_ecr_repository.existing_ecr[0].repository_url}:${local.actual_image_tag}"
      essential = true
      portMappings = [{
        containerPort = local.actual_container_port
        hostPort      = local.actual_container_port
      }]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.shared_alb_logs[0].name
          "awslogs-region"        = "sa-east-1"
          "awslogs-stream-prefix" = var.ecs_cluster_name
        }
      }
      environment = concat([
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = tostring(local.actual_container_port) },
        { name = "AWS_REGION", value = "sa-east-1" },
      ], var.base_url_path != "/" && var.base_url_path != "" ? [
        { name = "BASE_URL_PATH", value = var.base_url_path }
      ] : [])
      readonlyRootFilesystem = false
    }
  ])

  tags = var.common_tags
}

# ECS Service
resource "aws_ecs_service" "shared_alb_service" {
  count                             = var.create_alb ? 0 : 1
  name                              = var.app_name
  cluster                           = var.create_ecs_cluster ? var.ecs_cluster_name : data.aws_ecs_cluster.existing[0].arn
  task_definition                   = aws_ecs_task_definition.shared_alb_task[0].arn
  desired_count                     = var.desired_count
  launch_type                       = "FARGATE"
  propagate_tags                    = "SERVICE"
  enable_execute_command            = true
  health_check_grace_period_seconds = 60

  depends_on = [aws_lb_listener_rule.shared_alb_rule]

  network_configuration {
    security_groups  = [aws_security_group.shared_alb_service_sg[0].id]
    subnets          = local.discovered_private_subnets
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.shared_alb_target_group[0].arn
    container_name   = var.app_name
    container_port   = local.actual_container_port
  }

  tags = var.common_tags
}
