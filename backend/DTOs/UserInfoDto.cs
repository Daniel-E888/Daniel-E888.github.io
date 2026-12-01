namespace backend.DTOs;

public class UserInfoDto
{
    public string Email { get; set; } = string.Empty;
    public IEnumerable<string> Roles { get; set; } = Enumerable.Empty<string>();
}
