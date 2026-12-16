using Microsoft.AspNetCore.Mvc;
using ShiftFlow.Api.Data;

namespace ShiftFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly AppDbContext _db;

    public HealthController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var canConnect = await _db.Database.CanConnectAsync();
        return Ok(new
        {
            status = "ok",
            databaseConnected = canConnect,
            utcTime = DateTime.UtcNow
        });
    }
}