namespace SafeZoneAPI.Models
{
    public class Incident
    {
        public int Id { get; set; }
        public string Type { get; set; }
        public string? Description { get; set; }
        public string? Photo { get; set; }
        public double Lat { get; set; }
        public double Lng { get; set; }
        public string? Address { get; set; }
        public int UserId { get; set; }
        public User? User { get; set; }
        public bool IsActive { get; set; } = true;
        public string Status { get; set; } = "ממתין לטיפול";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}