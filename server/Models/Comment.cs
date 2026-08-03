namespace SafeZoneAPI.Models
{
    public class Comment
    {
        public int Id { get; set; }
        public int IncidentId { get; set; }
        public Incident? Incident { get; set; }
        public int UserId { get; set; }
        public User? User { get; set; }
        public string Text { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
