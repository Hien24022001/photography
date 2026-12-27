import type { Dictionary } from "./en";

// All Vietnamese text. Vietnamese has no plural forms.
export const vi: Dictionary = {
  dateLocale: "vi-VN",
  brand: "Thư viện ảnh",
  language: "Ngôn ngữ",
  signIn: "Đăng nhập",
  signOut: "Đăng xuất",
  logOut: "Đăng xuất",
  signedInAs: "Đăng nhập bằng",
  account: "Tài khoản",
  tryAgain: "Thử lại",
  reload: "Tải lại",
  email: "Email",
  password: "Mật khẩu",

  titles: {
    signIn: "Đăng nhập",
    changePassword: "Đặt mật khẩu mới",
    gallery: "Bộ ảnh của bạn",
    photos: "Ảnh",
    admin: "Quản trị",
  },

  notFound: {
    title: "Không tìm thấy trang",
    text: "Trang này không tồn tại, hoặc bạn không có quyền xem.",
    home: "Về trang chủ",
  },

  home: {
    signedInBadge: "Bạn đã đăng nhập",
    badge: "Thư viện ảnh riêng của bạn",
    welcome: "Chào mừng trở lại,",
    welcomeText:
      "Xem ảnh, chọn những tấm bạn yêu thích và tải ảnh đã chỉnh sửa.",
    heroStart: "Từng khoảnh khắc,",
    heroEnd: "chờ bạn lựa chọn.",
    heroText:
      "Xem ảnh chất lượng đầy đủ, chọn ảnh yêu thích và tải ảnh đã chỉnh sửa — tất cả ở một nơi riêng tư.",
    samples: "Ảnh minh họa",
    favorites: "24 ảnh yêu thích",
    editsReady: "Ảnh đã chỉnh xong",
    footer: "Ảnh hiển thị chỉ là hình minh họa.",
    scenes: {
      mountains: "Núi lúc hoàng hôn",
      ocean: "Biển lúc chạng vạng",
      forest: "Rừng thông trong sương",
      city: "Thành phố về đêm",
    },
    features: {
      private: {
        title: "Riêng tư tuyệt đối",
        text: "Chỉ bạn mở được bộ ảnh của mình. Không có liên kết công khai.",
      },
      pick: {
        title: "Chọn ảnh yêu thích",
        text: "Thả tim những tấm bạn thích để tạo danh sách chọn chỉ với một chạm.",
      },
      download: {
        title: "Tải ảnh đã chỉnh",
        text: "So sánh trước và sau, rồi tải ảnh hoàn thiện về máy.",
      },
    },
  },

  login: {
    title: "Chào mừng trở lại",
    subtitle: "Đăng nhập để xem bộ ảnh của bạn.",
    footer:
      "Tài khoản do thợ ảnh tạo cho bạn. Hãy kiểm tra email để lấy thông tin đăng nhập.",
    passwordPlaceholder: "Mật khẩu của bạn",
    showPassword: "Hiện mật khẩu",
    hidePassword: "Ẩn mật khẩu",
    signingIn: "Đang đăng nhập…",
    invalid: "Email hoặc mật khẩu không đúng.",
  },

  changePassword: {
    title: "Đặt mật khẩu mới",
    temporary:
      "Tài khoản của bạn đang dùng mật khẩu tạm. Hãy đổi mật khẩu để tiếp tục.",
    voluntary: "Nhập mật khẩu hiện tại, rồi chọn mật khẩu mới.",
    currentPassword: "Mật khẩu hiện tại",
    newPassword: "Mật khẩu mới",
    confirmPassword: "Nhập lại mật khẩu mới",
    show: (field) => `Hiện ${field.toLowerCase()}`,
    hide: (field) => `Ẩn ${field.toLowerCase()}`,
    met: "đạt",
    notMet: "chưa đạt",
    saving: "Đang lưu…",
    submit: "Đổi mật khẩu",
    wrongCurrent: "Mật khẩu hiện tại không đúng.",
  },

  validation: {
    emailTooLong: "Email tối đa 254 ký tự.",
    emailInvalid: "Nhập địa chỉ email hợp lệ.",
    enterEmail: "Nhập email của bạn.",
    enterPassword: "Nhập mật khẩu của bạn.",
    enterCurrent: "Nhập mật khẩu hiện tại.",
    passwordTooLong: "Mật khẩu tối đa 128 ký tự.",
    mismatch: "Mật khẩu nhập lại không khớp.",
    samePassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    length: "Ít nhất 10 ký tự",
    lower: "Một chữ thường",
    upper: "Một chữ hoa",
    number: "Một chữ số",
    special: "Một ký tự đặc biệt (ví dụ ! @ # $ %)",
  },

  tooManyAttempts: (seconds) => {
    const wait =
      seconds < 60 ? `${seconds} giây` : `${Math.ceil(seconds / 60)} phút`;
    return `Bạn thử quá nhiều lần. Vui lòng thử lại sau ${wait}.`;
  },

  count: {
    photos: (n) => `${n} ảnh`,
    picks: (n) => `${n} ảnh đã chọn`,
    edited: (n) => `${n} ảnh đã chỉnh`,
    notes: (n) => `${n} ghi chú`,
  },

  galleries: {
    eyebrow: "Bộ sưu tập riêng của bạn",
    titleStart: "Bộ ảnh",
    titleEnd: "của bạn",
    subtitle: "Mọi thứ từ buổi chụp của bạn, ở cùng một nơi.",
    actions: {
      pick: { title: "Chọn ảnh", text: "Thả tim những tấm bạn thích." },
      change: {
        title: "Yêu cầu chỉnh sửa",
        text: "Ghi chú trên ảnh đã chỉnh.",
      },
      download: { title: "Tải về", text: "Lưu trọn bộ ảnh hoàn thiện." },
    },
    empty: "Bạn chưa có bộ ảnh nào. Thợ ảnh sẽ thêm buổi chụp của bạn vào đây.",
    seeEdits: "Xem ảnh đã chỉnh",
    choose: "Chọn ảnh yêu thích",
    view: "Xem ảnh",
    seeAll: "Xem tất cả ảnh",
    progress: "Tiến độ",
    steps: ["Chọn ảnh", "Đang chỉnh sửa", "Sẵn sàng tải về"],
  },

  folder: {
    back: "Tất cả bộ ảnh",
    loading: "Đang tải ảnh",
    fallbackName: "Bộ ảnh",
    loadFailed: "Không tải được ảnh. Vui lòng thử lại sau giây lát.",
    noOriginal: "Không có ảnh gốc trùng tên",
    severalOriginals: "Có nhiều ảnh gốc trùng tên này",
    tabs: "Các mục của bộ ảnh",
    all: "Tất cả",
    workbook: "Đã chọn",
    edited: "Đã chỉnh",
    emptyAll: "Chưa có ảnh nào ở đây.",
    emptyWorkbook:
      "Bạn chưa chọn ảnh nào. Chạm vào tim trên ảnh ở mục Tất cả để thêm vào đây.",
    emptyEdited: "Chưa có ảnh đã chỉnh. Ảnh hoàn thiện sẽ xuất hiện ở đây.",
    unmatched: (n) =>
      `${n} ảnh đã chỉnh chưa khớp với ảnh gốc. Khách hàng không thấy các ảnh này. Ảnh đã chỉnh cần trùng tên với đúng một ảnh gốc (không tính phần mở rộng).`,
    zip: "Tải tất cả (zip)",
    download: (name) => `Tải ${name}`,
    downloadTitle: "Tải về",
    favorite: (name) => `Yêu thích ${name}`,
    notSaved: "Chưa lưu",
  },

  picks: {
    completed:
      "Bạn đã chốt ảnh và không thể đổi tim nữa. Nếu muốn thay đổi, hãy nhờ thợ ảnh mở lại.",
    happy: (n) => `Bạn đã ưng ý với ${n} ảnh? Hãy chốt danh sách chọn.`,
    complete: "Chốt ảnh đã chọn",
    confirmTitle: "Chốt danh sách ảnh?",
    confirmText: (n) =>
      `Bạn đã chọn ${n} ảnh. Sau khi xác nhận, bạn không thể thêm hay bỏ tim trong bộ ảnh này.`,
    keep: "Chọn tiếp",
    yes: "Đồng ý chốt",
    saving: "Đang lưu…",
    failed: "Không chốt được ảnh. Vui lòng thử lại.",
    needOne: "Hãy thả tim ít nhất một ảnh trước.",
  },

  guide: {
    button: "Hướng dẫn",
    done: "Đã hiểu",
    steps: [
      {
        title: "Chọn ảnh yêu thích",
        text: "Ở mục Tất cả, chạm vào tim trên những tấm bạn thích. Ảnh được lưu ở mục Đã chọn. Chọn xong, hãy chốt danh sách tại đó.",
      },
      {
        title: "Xem ảnh đã chỉnh",
        text: "Ảnh hoàn thiện nằm ở mục Đã chỉnh. Mở một ảnh và chọn Trước / sau để so với ảnh gốc.",
      },
      {
        title: "Yêu cầu chỉnh sửa",
        text: "Mở ảnh đã chỉnh và ghi chú cho thợ ảnh. Phản hồi hiển thị ngay tại đó.",
      },
      {
        title: "Tải về",
        text: "Bấm mũi tên trên ảnh để lưu, hoặc Tải tất cả (zip) ở mục Đã chọn và Đã chỉnh.",
      },
    ],
  },

  viewer: {
    open: (name) => `Mở ${name}`,
    view: "Xem",
    photo: "Ảnh",
    position: (i, total) => `${i} / ${total}`,
    beforeAfter: "Trước / sau",
    comments: "Ghi chú",
    close: "Đóng",
    previous: "Ảnh trước",
    next: "Ảnh sau",
    show: (name) => `Xem ${name}`,
    loading: "Đang tải ảnh…",
    noFull: "Ảnh này không có bản độ phân giải đầy đủ.",
    sharpening: "Đang làm nét…",
    loadFailed: "Không tải được ảnh. Hãy tải lại trang và thử lại.",
    zoomOut: "Thu nhỏ",
    zoomIn: "Phóng to",
    fitScreen: "Vừa màn hình",
    fit: "Vừa",
  },

  compare: {
    failed: "Không tải được ảnh so sánh. Hãy tải lại trang và thử lại.",
    divider: "Thanh chia trước và sau",
    original: (percent) => `${percent}% ảnh gốc`,
    altOriginal: (name) => `${name}, ảnh gốc`,
    altEdited: (name) => `${name}, đã chỉnh`,
    before: "Trước",
    after: "Sau",
    loading: "Đang tải ảnh so sánh…",
  },

  notes: {
    label: "Ghi chú",
    title: "Ghi chú chỉnh sửa",
    loadFailed: "Không tải được ghi chú.",
    loading: "Đang tải ghi chú",
    noneTitle: "Chưa có ghi chú",
    askTitle: "Cần gì để ảnh thật hoàn hảo?",
    noneText: "Khách hàng chưa viết gì cho ảnh này.",
    askText: "Cho thợ ảnh biết bạn muốn đổi gì, hoặc bạn thích điểm nào.",
    earlier: "Phiên bản trước",
    you: "Bạn",
    requests: "Yêu cầu nhanh",
    input: "Ghi chú của bạn",
    reply: "Viết phản hồi…",
    write: "Viết ghi chú…",
    sending: "Đang gửi",
    send: "Gửi",
    sendShortcut: "Gửi (Ctrl+Enter)",
    notSent: "Chưa gửi được. Vui lòng thử lại.",
    ideas: [
      { icon: "☀️", label: "Sáng hơn", text: "Chỉnh sáng hơn một chút nhé?" },
      { icon: "🔥", label: "Ấm hơn", text: "Chỉnh màu ấm hơn được không?" },
      { icon: "✨", label: "Làm da", text: "Làm da mịn hơn một chút nhé?" },
      { icon: "✂️", label: "Cắt ảnh", text: "Cắt ảnh sát hơn được không?" },
      { icon: "😍", label: "Thích quá", text: "Mình rất thích tấm này!" },
    ],
  },

  admin: {
    title: "Quản trị",
    subtitle: (email) => `Đăng nhập bằng ${email}. Thêm khách hàng ở bên dưới.`,
    home: "Về trang chủ",
    clientsHeading: "Khách hàng và thư mục",
    noClients: "Chưa có khách hàng.",
    noFolders: "Chưa có thư mục. Khách này chưa thấy gì.",
    createLabel: "Tạo tài khoản khách hàng",
    creating: "Đang tạo…",
    create: "Tạo tài khoản",
    created: "Đã tạo",
    emailed: "Thông tin đăng nhập đã được gửi qua email.",
    emailFailed: (reason) => `Không gửi email tự động được (${reason}).`,
    sendYourself: "Hãy gửi thông tin đăng nhập bên dưới cho khách.",
    temporaryPassword: "Mật khẩu tạm (chỉ hiện một lần):",
    mailApp: "Gửi bằng ứng dụng email của bạn",
    folderLabel: "Liên kết hoặc id thư mục Google Drive",
    folderPlaceholder: "Liên kết hoặc id thư mục Drive",
    checking: "Đang kiểm tra…",
    addFolder: "Thêm thư mục",
    mapped: (name) => `Đã thêm “${name}”.`,
    remove: "Gỡ",
    confirmRemove: (name, email) =>
      `Gỡ "${name}" khỏi ${email}? Khách sẽ không xem được nữa.`,
    picksCompleted: (date) => `Đã chốt ảnh ngày ${date}`,
    reopen: "Mở lại",
    confirmReopen: (name, email) =>
      `Cho phép ${email} chọn lại ảnh trong "${name}"?`,
    errors: {
      accountExists: "Email này đã có tài khoản.",
      unknownClient: "Không tìm thấy khách hàng.",
      pasteFolder: "Dán liên kết hoặc id thư mục Google Drive.",
      checkFailed: "Không kiểm tra được thư mục. Vui lòng thử lại.",
      alreadyMapped: "Thư mục này đã được thêm cho khách.",
      folderNotFound:
        "Không tìm thấy thư mục. Kiểm tra liên kết và đảm bảo thư mục đã được chia sẻ với tài khoản dịch vụ Google của ứng dụng.",
      notFolder: "Liên kết này là tệp, không phải thư mục.",
      driveDown: "Google Drive không phản hồi. Vui lòng thử lại sau.",
      emailNotConfigured: "Chưa cấu hình gửi email.",
      emailUnreachable: "Không kết nối được dịch vụ email.",
      emailRejected: (status) => `Dịch vụ email trả về lỗi ${status}.`,
    },
  },
};
