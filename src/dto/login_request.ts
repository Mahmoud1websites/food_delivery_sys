export class LoginRequest {
  email: string;
  password: string;

  constructor(email: string, password: string) {
    this.email = email;
    this.password = password;
  }

  static from(request: object): LoginRequest {
    const { email, password } = request as Record<string, string>;
    return new LoginRequest(email, password);
  }
}
