# ECS-specific variables

variable "vpc_id" {
  description = "ID de la VPC donde se despliega el stack"
  type        = string
}

variable "ecs_cluster_name" {
  description = "Nombre del cluster ECS"
  type        = string
}

variable "create_ecs_cluster" {
  description = "Crear un nuevo cluster ECS (true) o usar uno existente (false)"
  type        = bool
  default     = true
}

variable "existing_ecs_cluster_name" {
  description = "Nombre del cluster ECS existente (solo si create_ecs_cluster = false)"
  type        = string
  default     = ""
}

variable "ecs_task_cpu" {
  description = "CPU para la task de ECS (256, 512, 1024, 2048, 4096)"
  type        = string
  default     = "256"
}

variable "ecs_task_memory" {
  description = "Memoria para la task de ECS (512, 1024, 2048, etc.)"
  type        = string
  default     = "512"
}

variable "container_port" {
  description = "Puerto del contenedor (se auto-asigna si es 0)"
  type        = number
  default     = 8000
}

variable "auto_assign_port" {
  description = "Auto-asignar puerto basado en el nombre del proyecto (evita conflictos)"
  type        = bool
  default     = false
}

variable "health_check_path" {
  description = "Path para health check"
  type        = string
  default     = "/health/"
}

variable "ecs_min_capacity" {
  description = "Mínimo de tareas ECS"
  type        = number
  default     = 1
}

variable "ecs_max_capacity" {
  description = "Máximo de tareas ECS"
  type        = number
  default     = 2
}

variable "create_alb" {
  description = "Crear nuevo Application Load Balancer (true) o usar ALB existente (false)"
  type        = bool
  default     = false
}

variable "certificate_arn" {
  description = "ARN del certificado ACM para HTTPS (opcional)"
  type        = string
  default     = ""
}

variable "domain_name" {
  description = "Dominio personalizado para la aplicación (opcional, requiere certificate_arn)"
  type        = string
  default     = ""
}

variable "existing_alb_arn" {
  description = "ARN de ALB existente para reutilizar (opcional)"
  type        = string
  default     = ""
}

variable "base_url_path" {
  description = "Path base de la aplicación para ALB compartido (ej: /review-perfiles)"
  type        = string
  default     = "/review-perfiles"
}

variable "alb_rule_priority" {
  description = "Prioridad de la regla en ALB compartido (null = auto-calcular max+10)"
  type        = number
  default     = null
}

variable "create_ecr_repository" {
  description = "Crear nuevo repositorio ECR (true) o usar existente (false)"
  type        = bool
  default     = true
}

variable "existing_ecr_repository_name" {
  description = "Nombre del repositorio ECR existente (solo si create_ecr_repository = false)"
  type        = string
  default     = ""
}

variable "ecr_repository_prefix" {
  description = "Prefijo para el nombre del repositorio ECR (ej: 'pae_ds' para crear 'pae_ds/app-name')"
  type        = string
  default     = "pae_ds"
}

variable "image_tag" {
  description = "Tag de la imagen Docker en ECR (SHA del commit desde GitLab CI)"
  type        = string
  default     = null
}

variable "desired_count" {
  description = "Número de contenedores que queremos corriendo"
  type        = number
  default     = 1
}

# ═══════════════════════════════════════════════════════════════════════════════
# Autenticación Cognito en el ALB (SEGURIDAD OBLIGATORIA para ALB compartido)
# ═══════════════════════════════════════════════════════════════════════════════

variable "alb_auth_cognito_enabled" {
  description = "Habilitar autenticación Cognito en el ALB listener rule. DEBE ser true para ALB compartido."
  type        = bool
  default     = true
}

variable "cognito_user_pool_arn" {
  description = "ARN del Cognito User Pool"
  type        = string
  default     = ""
}

variable "cognito_user_pool_client_id" {
  description = "Client ID del Cognito User Pool App Client"
  type        = string
  default     = ""
}

variable "cognito_user_pool_domain" {
  description = "Dominio del Cognito User Pool"
  type        = string
  default     = ""
}

variable "cognito_session_cookie_name" {
  description = "Nombre de la cookie de sesión del ALB"
  type        = string
  default     = "AWSELBAuthSessionCookie"
}

variable "cognito_session_timeout" {
  description = "Timeout de sesión en segundos (604800 = 7 días)"
  type        = number
  default     = 604800
}

variable "cognito_scope" {
  description = "Scope de autenticación Cognito"
  type        = string
  default     = "openid"
}

variable "s3_bucket_name" {
  description = "Nombre del bucket S3 utilizado por la aplicación"
  type        = string
  default     = ""
}

variable "s3_root_prefix" {
  description = "Prefijo raíz en el bucket S3 para scoping de permisos IAM"
  type        = string
  default     = ""
}
