# Hoang Thanh Lam - Online CV

Personal CV of Hoang Thanh Lam, DevOps Engineer (Kubernetes, CI/CD, AWS), in English and Vietnamese.

**Live:** [thlmm.github.io](https://thlmm.github.io) · Tiếng Việt: [thlmm.github.io/vi](https://thlmm.github.io/vi/)

## Features

- Static site: plain HTML, CSS and JavaScript, no framework and no build step
- English and Vietnamese versions; switching language keeps the theme and scroll position
- Light and dark themes (follows the system setting, remembers your choice)
- Responsive layout for desktop and mobile
- Print stylesheet: **Save PDF** prints a clean A4 copy

## Structure

```
index.html      English CV (default page)
vi/index.html   Vietnamese CV
style.css       Layout, themes, print styles
script.js       Theme, language switch, mobile menu, photo viewer, copy email, print
assets/         Photos, favicon, technology icons
```

## Run locally

Open `index.html` in a browser, or serve the folder with any static server and open `http://localhost:8000`, for example:

```
python -m http.server 8000
```

## Credits

- Fonts: [Be Vietnam Pro](https://fonts.google.com/specimen/Be+Vietnam+Pro) and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) via Google Fonts
- Technology icons: [devicon](https://devicon.dev) (MIT)

The CV content and photos are personal. Please do not reuse them; feel free to borrow ideas from the code.
