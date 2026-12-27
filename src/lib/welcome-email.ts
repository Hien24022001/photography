// The login details a new client receives, by email or from the photographer's
// own mail app. In both languages: they haven't chosen one yet.
export function welcomeEmail(origin: string, email: string, password: string) {
  return {
    to: email,
    subject: "Thông tin đăng nhập thư viện ảnh / Your photo gallery login",
    text: [
      "Xin chào,",
      "",
      "Thư viện ảnh của bạn đã sẵn sàng.",
      "",
      `Đăng nhập tại: ${origin}/login`,
      `Email: ${email}`,
      `Mật khẩu tạm: ${password}`,
      "",
      "Ở lần đăng nhập đầu tiên, bạn sẽ được yêu cầu đặt mật khẩu của riêng mình.",
      "",
      "---",
      "",
      "Hello,",
      "",
      "Your photo gallery is ready.",
      "",
      `Sign in at: ${origin}/login`,
      `Email: ${email}`,
      `Temporary password: ${password}`,
      "",
      "You'll be asked to choose your own password the first time you sign in.",
    ].join("\n"),
  };
}
