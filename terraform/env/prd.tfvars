# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURACIÓN DE PRODUCCIÓN — front-review-perfiles
# ═══════════════════════════════════════════════════════════════════════════════
# TODO: Configurar cuando se habilite ambiente producción

environment    = "prd"
aws_account_id = ""
aws_region     = "sa-east-1"
vpc_id         = ""

ecs_cluster_name          = "front-review-perfiles-cluster"
create_ecs_cluster        = false
existing_ecs_cluster_name = "DataScienceCl"

ecs_task_cpu     = "256"
ecs_task_memory  = "512"
desired_count    = 1

container_port    = 8000
auto_assign_port  = false
health_check_path = "/health/"

create_ecr_repository = true
create_alb            = false
existing_alb_arn      = ""
base_url_path         = "/review-perfiles"

alb_auth_cognito_enabled    = true
cognito_user_pool_arn       = ""
cognito_user_pool_client_id = ""
cognito_user_pool_domain    = ""

common_tags = {
  managedBy   = "Terraform"
  environment = "production"
  project     = "front-review-perfiles"
  app         = "front-review-perfiles"
  owner       = "UDT-DATA SCIENCE"
  costcenter  = "AR10BAZ764"
}
