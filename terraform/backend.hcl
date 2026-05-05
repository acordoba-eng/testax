# Backend configuration for Terraform state
# El key se especifica en CI segun la rama:
#   develop → ${CI_PROJECT_PATH}/develop.tfstate
#   release → ${CI_PROJECT_PATH}/release.tfstate
#   main    → ${CI_PROJECT_PATH}/main.tfstate
#
# Uso en CI:
#   terraform init -backend-config="key=${CI_PROJECT_PATH}/${CI_COMMIT_BRANCH}.tfstate"

bucket         = "908157785645-terraform"
key            = "${CI_PROJECT_PATH}/main.tfstate"
encrypt        = true
dynamodb_table = "terraform-state-lock"
