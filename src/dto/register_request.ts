export class RegisterRequest {
  name: string;
  phone: string;
  email: string;
  password: string;

  constructor(name: string, phone: string, email: string, password: string) {
    this.name = name;
    this.phone = phone;
    this.email = email;
    this.password = password;
  }

  static from(request: object): RegisterRequest {
    const { name, phone, email, password } = request as Record<string, string>;
    return new RegisterRequest(name, phone, email, password);
  }
}
