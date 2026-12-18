29b8e9ea5e72639f87d36856864673d13ac0939ff9b73184dc9d537ebbc7afb3
jwt

3    "DefaultConnection": "Host=aws-0-eu-central-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.arntctjsjlmnxdgersqz;Password=T91AxytOtX6WO7CN;SSL Mode=Require;Trust Server Certificate=true"

T91AxytOtX6WO7CN
supabase

dotnet user-secrets set "Jwt:Key" "29b8e9ea5e72639f87d36856864673d13ac0939ff9b73184dc9d537ebbc7afb3!"
dotnet user-secrets set "Jwt:Issuer" "ShiftFlow.Api"
dotnet user-secrets set "Jwt:Audience" "ShiftFlow.Client"

dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=aws-0-eu-central-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.arntctjsjlmnxdgersqz;Password=T91AxytOtX6WO7CN;SSL Mode=Require;Trust Server Certificate=true"