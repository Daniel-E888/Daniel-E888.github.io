using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public class BlogpostCreateDto
{
    [Required]
    public string Titel { get; set; } = string.Empty;

    [Required]
    public string Inhoud { get; set; } = string.Empty;

    public DateTime Publicatiedatum { get; set; }
}
