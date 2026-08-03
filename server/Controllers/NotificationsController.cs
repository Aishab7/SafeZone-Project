using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SafeZoneAPI.Models;

namespace SafeZoneAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class NotificationsController : ControllerBase
    {
        private readonly SafeZoneContext _context;

        public NotificationsController(SafeZoneContext context)
        {
            _context = context;
        }

        // GET: api/Notifications/user/5
        [HttpGet("user/{userId}")]
        public IActionResult GetByUser(int userId)
        {
            try
            {
                var notifications = _context.Notifications
                    .Include(n => n.Incident)
                    .Where(n => n.UserId == userId)
                    .OrderByDescending(n => n.CreatedAt)
                    .ToList();
                return Ok(notifications);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בטעינת ההתראות: " + ex.Message);
            }
        }

        // PUT: api/Notifications/read/5
        [HttpPut("read/{id}")]
        public IActionResult MarkAsRead(int id)
        {
            try
            {
                var notification = _context.Notifications.Find(id);
                if (notification == null)
                    return NotFound("התראה לא נמצאה");

                notification.IsRead = true;
                _context.SaveChanges();
                return Ok(notification);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בעדכון ההתראה: " + ex.Message);
            }
        }

        // POST: api/Notifications
        [HttpPost]
        public IActionResult Add(Notification notification)
        {
            try
            {
                var userExists = _context.Users.Any(u => u.Id == notification.UserId);
                if (!userExists)
                    return BadRequest("המשתמש לא קיים");

                _context.Notifications.Add(notification);
                _context.SaveChanges();
                return Ok(notification);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בשמירת ההתראה: " + ex.Message);
            }
        }
    }
}
