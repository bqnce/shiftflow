FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY ShiftFlow.Api/ShiftFlow.Api.csproj ShiftFlow.Api/
RUN dotnet restore ShiftFlow.Api/ShiftFlow.Api.csproj

COPY ShiftFlow.Api/ ShiftFlow.Api/
WORKDIR /src/ShiftFlow.Api
RUN dotnet publish ShiftFlow.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet ShiftFlow.Api.dll"]