# ═══════════════════════════════════════════════════════════════════════════════
# ECS Fargate Outputs
# ═══════════════════════════════════════════════════════════════════════════════

output "ecs_cluster_name" {
  description = "Nombre del cluster ECS donde se desplegó el servicio"
  value       = var.ecs_cluster_name
}

output "vpc_id" {
  description = "ID de la VPC utilizada"
  value       = var.vpc_id
}

output "discovered_private_subnets" {
  description = "IDs de subnets privadas descubiertas o especificadas"
  value       = local.discovered_private_subnets
}

output "discovered_public_subnets" {
  description = "IDs de subnets públicas descubiertas automáticamente"
  value       = local.discovered_public_subnets
}

output "public_subnets" {
  description = "IDs de los subnets públicos identificados"
  value       = var.create_alb ? module.ecs_fargate_service[0].public_subnets : []
}

output "private_subnets" {
  description = "IDs de los subnets privados identificados"
  value       = var.create_alb ? module.ecs_fargate_service[0].private_subnets : []
}

output "certificate_arn" {
  description = "ARN del certificado ACM utilizado"
  value       = var.create_alb && var.domain_name != "" ? module.ecs_fargate_service[0].certificate_arn : null
}

output "shared_alb_target_group_arn" {
  description = "ARN del Target Group creado para ALB compartido"
  value       = var.create_alb ? null : aws_lb_target_group.shared_alb_target_group[0].arn
}

output "shared_alb_rule_arn" {
  description = "ARN de la regla creada en ALB compartido"
  value       = var.create_alb ? null : aws_lb_listener_rule.shared_alb_rule[0].arn
}

output "ecr_repository_url" {
  description = "URL del repositorio ECR utilizado"
  value = var.create_alb ? null : (
    var.create_ecr_repository ? aws_ecr_repository.app_ecr[0].repository_url : data.aws_ecr_repository.existing_ecr[0].repository_url
  )
}

output "alb_rule_priority" {
  description = "Prioridad asignada a la regla del ALB"
  value       = var.create_alb ? null : local.actual_alb_rule_priority
}

output "deployment_info" {
  description = "Información del deployment en formato JSON"
  value = jsonencode({
    app_name          = var.app_name
    environment       = var.environment
    ecs_cluster       = var.ecs_cluster_name
    container_port    = local.actual_container_port
    health_check_path = var.health_check_path
    desired_count     = var.desired_count
    cpu               = var.ecs_task_cpu
    memory            = var.ecs_task_memory
    vpc_id            = var.vpc_id
    alb_mode          = var.create_alb ? "own" : "shared"
    base_url_path     = var.create_alb ? "/" : var.base_url_path
    alb_rule_priority = var.create_alb ? null : local.actual_alb_rule_priority
  })
}
