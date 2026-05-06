# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURACIÓN DE DESARROLLO — front-review-perfiles
# ═══════════════════════════════════════════════════════════════════════════════

environment    = "dev"
aws_account_id = "908157785645"
aws_region     = "sa-east-1"

# Configuración de Red
vpc_id = "vpc-0a8c5efd42c230c71"

# Image tag — resuelto automáticamente por data source (git SHA o último tag en ECR)
# No definir aquí — el data "external" "git_commit_sha" lo calcula en el runner

# Auto-discovery de subnets (por tags Type=Private/Public)
private_subnet_ids = []

# ═══════════════════════════════════════════════════════════════════════════════
# CLUSTER ECS: Usar cluster existente compartido
# ═══════════════════════════════════════════════════════════════════════════════
ecs_cluster_name          = "front-review-perfiles-cluster"
create_ecs_cluster        = false
existing_ecs_cluster_name = "DataScienceCl"

# Configuración de ECS (app liviana — Node.js)
ecs_task_cpu     = "256"
ecs_task_memory  = "512"
ecs_min_capacity = 1
ecs_max_capacity = 2
desired_count    = 1

# Contenedor — Puerto 8000 (contrato ALB)
container_port    = 8000
auto_assign_port  = false
health_check_path = "/health/"

# ═══════════════════════════════════════════════════════════════════════════════
# ECR Repository — ya existe (creado por pipeline dockerize)
# ═══════════════════════════════════════════════════════════════════════════════
create_ecr_repository        = false
existing_ecr_repository_name = "pae_ds/front-review-perfiles"

# ═══════════════════════════════════════════════════════════════════════════════
# Application Load Balancer — Compartido (DataScienceALB)
# ═══════════════════════════════════════════════════════════════════════════════
create_alb      = false
certificate_arn = "arn:aws:acm:sa-east-1:908157785645:certificate/f3b394c3-3756-4e01-bb63-25efbddf30f7"
domain_name     = "ds.pan-energy.link"

existing_alb_arn = "arn:aws:elasticloadbalancing:sa-east-1:908157785645:loadbalancer/app/DataScienceALB/f40ed0e2b928e836"
base_url_path    = "/review-perfiles"
# alb_rule_priority se calcula automáticamente

# ═══════════════════════════════════════════════════════════════════════════════
# AUTENTICACIÓN COGNITO (OBLIGATORIO para ALB compartido)
# ═══════════════════════════════════════════════════════════════════════════════
# ⚠️  SIN ESTO LA APP ES DE ACCESO PÚBLICO
alb_auth_cognito_enabled    = true
cognito_user_pool_arn       = "arn:aws:cognito-idp:sa-east-1:908157785645:userpool/sa-east-1_EGDiMHNSV"
cognito_user_pool_client_id = "4n6n6gncrluf01jdh9gsbh7c5j"
cognito_user_pool_domain    = "sa-east-1egdimhnsv"
cognito_session_cookie_name = "AWSELBAuthSessionCookie"
cognito_session_timeout     = 604800
cognito_scope               = "openid"

# Tags comunes FinOps
common_tags = {
  managedBy   = "Terraform"
  environment = "development"
  project     = "front-review-perfiles"
  app         = "front-review-perfiles"
  owner       = "UDT-DATA SCIENCE"
  costcenter  = "AR10BAZ764"
}
