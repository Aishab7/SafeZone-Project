using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using SafeZoneAPI.Models;

namespace SafeZoneAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class IncidentsController : ControllerBase
    {
        private readonly SafeZoneContext _context;

        public IncidentsController(SafeZoneContext context)
        {
            _context = context;
        }

        // GET: api/Incidents
        [HttpGet]
        public IActionResult GetAll()
        {
            try
            {
                var incidents = _context.Incidents
                    .Include(i => i.User)
                    .OrderByDescending(i => i.CreatedAt)
                    .ToList();
                foreach (var i in incidents) if (i.User != null) i.User.Password = "";
                return Ok(incidents);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בטעינת האירועים: " + ex.Message);
            }
        }

        // GET: api/Incidents/5
        [HttpGet("{id}")]
        public IActionResult GetById(int id)
        {
            try
            {
                var incident = _context.Incidents
                    .Include(i => i.User)
                    .FirstOrDefault(i => i.Id == id);
                if (incident == null)
                    return NotFound("אירוע לא נמצא");
                if (incident.User != null) incident.User.Password = "";
                return Ok(incident);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בטעינת האירוע: " + ex.Message);
            }
        }

        // GET: api/Incidents/nearby?lat=32.08&lng=34.78&radius=5
        [HttpGet("nearby")]
        public IActionResult GetNearby(double lat, double lng, double radius = 5)
        {
            try
            {
                var incidents = _context.Incidents
                    .Include(i => i.User)
                    .Where(i => i.IsActive)
                    .ToList()
                    .Where(i =>
                    {
                        var distance = GetDistance(lat, lng, i.Lat, i.Lng);
                        return distance <= radius;
                    })
                    .OrderByDescending(i => i.CreatedAt)
                    .ToList();
                foreach (var i in incidents) if (i.User != null) i.User.Password = "";
                return Ok(incidents);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בחיפוש אירועים קרובים: " + ex.Message);
            }
        }

        // POST: api/Incidents
        [HttpPost]
        public IActionResult Add(Incident incident)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(incident.Type))
                    return BadRequest("יש לבחור סוג אירוע");
                if (string.IsNullOrWhiteSpace(incident.Description))
                    return BadRequest("יש להוסיף תיאור לאירוע");
                if (incident.Lat < -90 || incident.Lat > 90 || incident.Lng < -180 || incident.Lng > 180)
                    return BadRequest("מיקום לא תקין");

                var reporter = _context.Users.Find(incident.UserId);
                if (reporter == null)
                    return BadRequest("משתמש לא קיים");

                incident.Status = string.IsNullOrWhiteSpace(incident.Status) ? "ממתין לטיפול" : incident.Status;
                _context.Incidents.Add(incident);
                _context.SaveChanges();

                // 🔔 יצירת התראות אוטומטית למשתמשים קרובים (מלבד מי שדיווח)
                try
                {
                    var otherUsers = _context.Users
                        .Where(u => u.Id != incident.UserId && u.Lat != null && u.Lng != null)
                        .ToList();

                    foreach (var u in otherUsers)
                    {
                        var distance = GetDistance(incident.Lat, incident.Lng, u.Lat!.Value, u.Lng!.Value);
                        if (distance <= u.Radius)
                        {
                            _context.Notifications.Add(new Notification
                            {
                                UserId = u.Id,
                                IncidentId = incident.Id,
                                IsRead = false
                            });
                        }
                    }
                    _context.SaveChanges();
                }
                catch
                {
                    // גם אם יצירת ההתראות נכשלה, הדיווח עצמו כבר נשמר בהצלחה
                }

                if (incident.User != null) incident.User.Password = "";
                return Ok(incident);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בשמירת האירוע: " + ex.Message);
            }
        }

        // PUT: api/Incidents/5
        [HttpPut("{id}")]
        public IActionResult Update(int id, Incident incident)
        {
            try
            {
                var existing = _context.Incidents.Find(id);
                if (existing == null)
                    return NotFound("אירוע לא נמצא");

                existing.Type = incident.Type;
                existing.Description = incident.Description;
                existing.IsActive = incident.IsActive;
                _context.SaveChanges();
                return Ok(existing);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בעדכון האירוע: " + ex.Message);
            }
        }

        // PUT: api/Incidents/status/5
        [HttpPut("status/{id}")]
        public IActionResult UpdateStatus(int id, [FromBody] string status)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(status))
                    return BadRequest("יש לציין סטטוס");

                var incident = _context.Incidents.Find(id);
                if (incident == null)
                    return NotFound("אירוע לא נמצא");

                incident.Status = status;
                _context.SaveChanges();
                return Ok(incident);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בעדכון הסטטוס: " + ex.Message);
            }
        }

        // DELETE: api/Incidents/5
        [HttpDelete("{id}")]
        public IActionResult Delete(int id)
        {
            try
            {
                var incident = _context.Incidents.Find(id);
                if (incident == null)
                    return NotFound("אירוע לא נמצא");

                _context.Incidents.Remove(incident);
                _context.SaveChanges();
                return Ok("נמחק בהצלחה");
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה במחיקת האירוע: " + ex.Message);
            }
        }

        // חישוב מרחק בין שתי נקודות GPS
        private double GetDistance(double lat1, double lng1, double lat2, double lng2)
        {
            var R = 6371;
            var dLat = (lat2 - lat1) * Math.PI / 180;
            var dLng = (lng2 - lng1) * Math.PI / 180;
            var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                    Math.Cos(lat1 * Math.PI / 180) * Math.Cos(lat2 * Math.PI / 180) *
                    Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
            var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
            return R * c;
        }
    }
}