using Microsoft.EntityFrameworkCore;

namespace SafeZoneAPI.Models
{
    public class SafeZoneContext : DbContext
    {
        public SafeZoneContext(DbContextOptions<SafeZoneContext> options)
        : base(options) { }

        public DbSet<User> Users { get; set; }
        public DbSet<Incident> Incidents { get; set; }
        public DbSet<Comment> Comments { get; set; }
        public DbSet<Notification> Notifications { get; set; }
    }
}
