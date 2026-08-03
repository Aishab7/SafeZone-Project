namespace SafeZoneAPI.Models
{
    public class User
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string Password { get; set; }
        public string? Phone { get; set; }
        public string? Photo { get; set; }
        public double? Lat { get; set; }
        public double? Lng { get; set; }
        public double Radius { get; set; } = 5;
        public string? FacebookId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
