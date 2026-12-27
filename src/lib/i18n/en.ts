// All English text. `vi.ts` must have the same shape, which the type checks.
const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export const en = {
  /** For dates and times. */
  dateLocale: "en-US",
  brand: "Photo Gallery",
  language: "Language",
  signIn: "Sign in",
  signOut: "Sign out",
  logOut: "Log out",
  signedInAs: "Signed in as",
  account: "Account",
  tryAgain: "Try again",
  reload: "Reload",
  email: "Email",
  password: "Password",

  titles: {
    signIn: "Sign in",
    changePassword: "Choose a new password",
    gallery: "Your gallery",
    photos: "Photos",
    admin: "Admin",
  },

  notFound: {
    title: "Page not found",
    text: "This page doesn't exist, or you don't have access to it.",
    home: "Back to home",
  },

  home: {
    signedInBadge: "You're signed in",
    badge: "Your private photo gallery",
    welcome: "Welcome back,",
    welcomeText:
      "Browse your photos, pick your favorites and download the finished edits.",
    heroStart: "Every frame,",
    heroEnd: "ready to choose.",
    heroText:
      "View your shoot in full quality, pick your favorites and download the finished edits — all in one private place.",
    samples: "Sample photos",
    favorites: "24 favorites",
    editsReady: "Edits ready",
    footer: "Photos shown are illustrations.",
    scenes: {
      mountains: "Mountains at sunset",
      ocean: "Ocean at dusk",
      forest: "Pine forest in mist",
      city: "City skyline at night",
    },
    features: {
      private: {
        title: "Private by design",
        text: "Only you can open your gallery. No public links, no guessing.",
      },
      pick: {
        title: "Pick your favorites",
        text: "Heart the shots you love and build your workbook in a tap.",
      },
      download: {
        title: "Download your edits",
        text: "See before and after, then take the finished photos home.",
      },
    },
  },

  login: {
    title: "Welcome back",
    subtitle: "Sign in to view your gallery.",
    footer:
      "Accounts are created by your photographer. Check your email for your login details.",
    passwordPlaceholder: "Your password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    signingIn: "Signing in…",
    invalid: "Incorrect email or password.",
  },

  changePassword: {
    title: "Choose a new password",
    temporary:
      "Your account was set up with a temporary password. Replace it to continue.",
    voluntary: "Enter your current password, then choose a new one.",
    currentPassword: "Current password",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    show: (field: string) => `Show ${field.toLowerCase()}`,
    hide: (field: string) => `Hide ${field.toLowerCase()}`,
    met: "met",
    notMet: "not met",
    saving: "Saving…",
    submit: "Change password",
    wrongCurrent: "Current password is incorrect.",
  },

  validation: {
    emailTooLong: "Email must be at most 254 characters.",
    emailInvalid: "Enter a valid email address.",
    enterEmail: "Enter your email.",
    enterPassword: "Enter your password.",
    enterCurrent: "Enter your current password.",
    passwordTooLong: "Password must be at most 128 characters.",
    mismatch: "Passwords don't match.",
    samePassword: "Choose a password different from your current one.",
    length: "At least 10 characters",
    lower: "One lowercase letter",
    upper: "One uppercase letter",
    number: "One number",
    special: "One special character (e.g. ! @ # $ %)",
  },

  tooManyAttempts: (seconds: number) => {
    const wait =
      seconds < 60
        ? count(seconds, "second", "seconds")
        : count(Math.ceil(seconds / 60), "minute", "minutes");
    return `Too many attempts. Please try again in ${wait}.`;
  },

  count: {
    photos: (n: number) => count(n, "photo", "photos"),
    picks: (n: number) => count(n, "pick", "picks"),
    edited: (n: number) => `${n} edited`,
    notes: (n: number) => count(n, "note", "notes"),
  },

  galleries: {
    eyebrow: "Your private collection",
    titleStart: "Your",
    titleEnd: "gallery",
    subtitle: "Everything from your shoot, in one place.",
    actions: {
      pick: { title: "Pick favorites", text: "Heart the photos you love." },
      change: { title: "Ask for changes", text: "Leave a note on any edit." },
      download: { title: "Download", text: "Keep your finished set." },
    },
    empty:
      "There are no galleries for you yet. Your photographer will add your shoot here.",
    seeEdits: "See your edits",
    choose: "Choose favorites",
    view: "View photos",
    seeAll: "See all photos",
    progress: "Progress",
    steps: ["Pick favorites", "Editing", "Ready to download"],
  },

  folder: {
    back: "All galleries",
    loading: "Loading photos",
    fallbackName: "Gallery",
    loadFailed: "We couldn't load these photos. Please try again in a moment.",
    noOriginal: "No original has this name",
    severalOriginals: "Several originals have this name",
    tabs: "Gallery tabs",
    all: "All",
    workbook: "Workbook",
    edited: "Edited",
    emptyAll: "There are no photos here yet.",
    emptyWorkbook:
      "No favorites yet. Tap the heart on a photo in All to add it here.",
    emptyEdited: "No edited photos yet. Finished edits will show up here.",
    unmatched: (n: number) =>
      `${n === 1 ? "1 edited photo isn't" : `${n} edited photos aren't`} matched to an original. Clients can't see unmatched edits. An edit needs the same filename as exactly one original (the extension doesn't matter).`,
    zip: "Download all as zip",
    download: (name: string) => `Download ${name}`,
    downloadTitle: "Download",
    favorite: (name: string) => `Favorite ${name}`,
    notSaved: "Not saved",
  },

  picks: {
    completed:
      "Your picks are complete and hearts are locked. To change them, ask your photographer to reopen them.",
    happy: (n: number) =>
      `Happy with your ${count(n, "photo", "photos")}? Mark your picks as complete.`,
    complete: "Complete my picks",
    confirmTitle: "Complete your picks?",
    confirmText: (n: number) =>
      `You picked ${count(n, "photo", "photos")}. After you confirm, you can't add or remove hearts in this gallery.`,
    keep: "Keep picking",
    yes: "Yes, complete",
    saving: "Saving…",
    failed: "Couldn't complete your picks. Try again.",
    needOne: "Heart at least one photo first.",
  },

  guide: {
    button: "How it works",
    done: "Got it",
    steps: [
      {
        title: "Pick your favorites",
        text: "In All, tap the heart on each photo you love. Your picks are saved in Workbook. When you're done, complete your picks there.",
      },
      {
        title: "Review your edits",
        text: "Finished photos appear in Edited. Open one and choose Before / after to compare it with the original.",
      },
      {
        title: "Ask for changes",
        text: "Open an edited photo and write a note to your photographer. Replies show up in the same place.",
      },
      {
        title: "Download",
        text: "Use the arrow on any photo to save it, or Download all as zip in Workbook and Edited.",
      },
    ],
  },

  viewer: {
    open: (name: string) => `Open ${name}`,
    view: "View",
    photo: "Photo",
    position: (i: number, total: number) => `${i} of ${total}`,
    beforeAfter: "Before / after",
    comments: "Comments",
    close: "Close",
    previous: "Previous photo",
    next: "Next photo",
    show: (name: string) => `Show ${name}`,
    loading: "Loading photo…",
    noFull: "Full resolution isn't available for this photo.",
    sharpening: "Sharpening…",
    loadFailed: "We couldn't load this photo. Reload the page and try again.",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    fitScreen: "Fit to screen",
    fit: "Fit",
  },

  compare: {
    failed: "We couldn't load this comparison. Reload the page and try again.",
    divider: "Before and after divider",
    original: (percent: number) => `${percent}% original`,
    altOriginal: (name: string) => `${name}, original`,
    altEdited: (name: string) => `${name}, edited`,
    before: "Before",
    after: "After",
    loading: "Loading comparison…",
  },

  notes: {
    label: "Comments",
    title: "Retouch notes",
    loadFailed: "We couldn't load your notes.",
    loading: "Loading notes",
    noneTitle: "No notes yet",
    askTitle: "What would make it perfect?",
    noneText: "Your client hasn't written about this one.",
    askText: "Tell your photographer what you'd change, or what you love.",
    earlier: "Earlier version",
    you: "You",
    requests: "Quick requests",
    input: "Your comment",
    reply: "Write a reply…",
    write: "Write a note…",
    sending: "Sending",
    send: "Send",
    sendShortcut: "Send (Ctrl+Enter)",
    notSent: "Not sent. Try again.",
    ideas: [
      {
        icon: "☀️",
        label: "Brighter",
        text: "Could you make it a bit brighter?",
      },
      { icon: "🔥", label: "Warmer", text: "Could the colors be warmer?" },
      {
        icon: "✨",
        label: "Retouch",
        text: "Could you soften the skin a little?",
      },
      { icon: "✂️", label: "Crop", text: "Could you crop it tighter?" },
      { icon: "😍", label: "Love it", text: "I love this one!" },
    ],
  },

  admin: {
    title: "Admin",
    subtitle: (email: string) =>
      `Signed in as ${email}. Onboard a client below.`,
    home: "Back to home",
    clientsHeading: "Clients and folders",
    noClients: "No clients yet.",
    noFolders: "No folders yet. This client sees nothing.",
    createLabel: "Create a client account",
    creating: "Creating…",
    create: "Create account",
    created: "Created",
    emailed: "Login details were emailed to them.",
    emailFailed: (reason: string) =>
      `Couldn't email them automatically (${reason}).`,
    sendYourself: "Send them their login details below.",
    temporaryPassword: "Temporary password (shown once):",
    mailApp: "Email these details from your mail app",
    folderLabel: "Google Drive folder link or id",
    folderPlaceholder: "Drive folder link or id",
    checking: "Checking…",
    addFolder: "Add folder",
    mapped: (name: string) => `Mapped “${name}”.`,
    remove: "Remove",
    confirmRemove: (name: string, email: string) =>
      `Remove "${name}" from ${email}? They will lose access to it.`,
    picksCompleted: (date: string) => `Picks completed ${date}`,
    reopen: "Reopen picks",
    confirmReopen: (name: string, email: string) =>
      `Let ${email} change their picks in "${name}" again?`,
    errors: {
      accountExists: "An account with that email already exists.",
      unknownClient: "Unknown client.",
      pasteFolder: "Paste a Google Drive folder link or its id.",
      checkFailed: "Couldn't check that folder. Try again.",
      alreadyMapped: "That folder is already mapped to this client.",
      folderNotFound:
        "Folder not found. Check the link, and that the folder is shared with the app's Google service account.",
      notFolder: "That link is a file, not a folder.",
      driveDown: "Google Drive is not responding. Try again in a moment.",
      emailNotConfigured: "Email sending is not configured.",
      emailUnreachable: "Could not reach the email provider.",
      emailRejected: (status: string) =>
        `The email provider returned ${status}.`,
    },
  },
};

export type Dictionary = typeof en;
