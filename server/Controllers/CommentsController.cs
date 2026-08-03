using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SafeZoneAPI.Models;

namespace SafeZoneAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CommentsController : ControllerBase
    {
        private readonly SafeZoneContext _context;

        public CommentsController(SafeZoneContext context)
        {
            _context = context;
        }

        [HttpGet("incident/{incidentId}")]
        public IActionResult GetByIncident(int incidentId)
        {
            try
            {
                var comments = _context.Comments
                    .Include(c => c.User)
                    .Where(c => c.IncidentId == incidentId)
                    .OrderByDescending(c => c.CreatedAt)
                    .ToList();
                foreach (var c in comments) if (c.User != null) c.User.Password = "";
                return Ok(comments);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בטעינת התגובות: " + ex.Message);
            }
        }

        [HttpPost]
        public IActionResult Add(Comment comment)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(comment.Text))
                    return BadRequest("יש להזין תוכן לתגובה");

                var incidentExists = _context.Incidents.FirstOrDefault(i => i.Id == comment.IncidentId);
                if (incidentExists == null)
                    return BadRequest("האירוע לא קיים");
                if (incidentExists.Status == "נסגר")
                    return BadRequest("האירוע נסגר — לא ניתן להוסיף תגובות נוספות");

                var userExists = _context.Users.Any(u => u.Id == comment.UserId);
                if (!userExists)
                    return BadRequest("המשתמש לא קיים");

                _context.Comments.Add(comment);
                _context.SaveChanges();
                return Ok(comment);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בשמירת התגובה: " + ex.Message);
            }
        }

        [HttpDelete("{id}")]
        public IActionResult Delete(int id)
        {
            try
            {
                var comment = _context.Comments.Find(id);
                if (comment == null)
                    return NotFound("תגובה לא נמצאה");

                _context.Comments.Remove(comment);
                _context.SaveChanges();
                return Ok("נמחק בהצלחה");
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה במחיקת התגובה: " + ex.Message);
            }
        }
    }
}