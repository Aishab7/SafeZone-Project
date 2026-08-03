using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SafeZoneAPI.Models;

namespace SafeZoneAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class UsersController : ControllerBase
    {
        private readonly SafeZoneContext _context;
        public UsersController(SafeZoneContext context)
        {
            _context = context;
        }

        private object ToSafeUser(User u) => new
        {
            u.Id,
            u.Name,
            u.Email,
            u.Phone,
            u.Photo,
            u.Lat,
            u.Lng,
            u.Radius,
            u.FacebookId,
            u.CreatedAt
        };

        [HttpGet]
        public IActionResult GetAll()
        {
            try
            {
                var users = _context.Users.ToList().Select(ToSafeUser);
                return Ok(users);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בטעינת המשתמשים: " + ex.Message);
            }
        }

        [HttpGet("{id}")]
        public IActionResult GetById(int id)
        {
            try
            {
                var user = _context.Users.Find(id);
                if (user == null)
                    return NotFound("משתמש לא נמצא");
                return Ok(ToSafeUser(user));
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בטעינת המשתמש: " + ex.Message);
            }
        }

        [HttpPost("register")]
        public IActionResult Register(User user)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(user.Name))
                    return BadRequest("יש להזין שם");
                if (string.IsNullOrWhiteSpace(user.Email) || !user.Email.Contains("@"))
                    return BadRequest("יש להזין אימייל תקין");
                if (string.IsNullOrWhiteSpace(user.Password) || user.Password.Length < 4)
                    return BadRequest("הסיסמה חייבת להכיל לפחות 4 תווים");

                var existing = _context.Users
                    .FirstOrDefault(u => u.Email == user.Email);
                if (existing != null)
                    return BadRequest("האימייל כבר קיים");

                user.Password = BCrypt.Net.BCrypt.HashPassword(user.Password);

                _context.Users.Add(user);
                _context.SaveChanges();
                return Ok(ToSafeUser(user));
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בהרשמה: " + ex.Message);
            }
        }

        [HttpPost("login")]
        public IActionResult Login(LoginRequest login)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(login.Email) || string.IsNullOrWhiteSpace(login.Password))
                    return BadRequest("יש להזין אימייל וסיסמה");

                var existing = _context.Users
                    .FirstOrDefault(u => u.Email == login.Email);

                if (existing == null || !BCrypt.Net.BCrypt.Verify(login.Password, existing.Password))
                    return BadRequest("אימייל או סיסמה שגויים");

                return Ok(ToSafeUser(existing));
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בהתחברות: " + ex.Message);
            }
        }

        [HttpPut("{id}")]
        public IActionResult Update(int id, UpdateUserDto dto)
        {
            try
            {
                var existing = _context.Users.Find(id);
                if (existing == null)
                    return NotFound("משתמש לא נמצא");

                if (dto.Name != null) existing.Name = dto.Name;
                existing.Phone = dto.Phone;
                existing.Photo = dto.Photo;
                existing.Lat = dto.Lat;
                existing.Lng = dto.Lng;
                if (dto.Radius.HasValue) existing.Radius = dto.Radius.Value;
                _context.SaveChanges();
                return Ok(ToSafeUser(existing));
            }
            catch (Exception ex)
            {
                return StatusCode(500, "שגיאה בעדכון המשתמש: " + ex.Message);
            }
        }
    }

    public class LoginRequest
    {
        public string Email { get; set; }
        public string Password { get; set; }
    }

    public class UpdateUserDto
    {
        public string? Name { get; set; }
        public string? Phone { get; set; }
        public string? Photo { get; set; }
        public double? Lat { get; set; }
        public double? Lng { get; set; }
        public double? Radius { get; set; }
    }
}