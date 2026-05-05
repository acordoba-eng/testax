variable "app_name" {
  description = "Nombre de la aplicación"
  type        = string
  default     = "front-review-perfiles"
}

variable "environment" {
  description = "Ambiente (dev/test/prod)"
  type        = string
}

variable "aws_region" {
  description = "Región AWS"
  type        = string
  default     = "sa-east-1"
}

variable "aws_account_id" {
  description = "ID de cuenta AWS"
  type        = string
}

variable "private_subnet_ids" {
  description = "IDs de subnets privadas (opcional - se descubren automáticamente si no se especifican)"
  type        = list(string)
  default     = []
}

variable "common_tags" {
  description = "Tags comunes FinOps (managedBy, environment, project, app, owner, costcenter)"
  type        = map(string)
  default     = {}
}
