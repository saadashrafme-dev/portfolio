# Saad Ashraf portfolio

Open the production preview at http://127.0.0.1:3100 or the development server at http://127.0.0.1:3000. Both bind to loopback. Nothing is deployed.

## Run locally

In PowerShell use the workspace runtime if Node is missing from PATH.

```powershell
Set-Location D:\Portfolio\website
$env:Path = "$pwd\node-v22.16.0-win-x64;" + $env:Path
npm.cmd run dev
```

On a fresh checkout install a maintained Node 22 release or newer compatible LTS and run `npm ci` first. The portable Windows runtime is excluded from source control. Stop a foreground server with Ctrl+C. For the background preview, check the owning process with `Get-NetTCPConnection -LocalPort 3100 -State Listen` before stopping that process. Avoid running multiple servers on the same port.

```powershell
npm.cmd run lint
node_modules\.bin\tsc.cmd --noEmit
npm.cmd run build
npm.cmd start
```

Run `npm.cmd test` from another terminal against the preview with the current project and sample blog content. It uses Playwright with Microsoft Edge, writes PNGs into screenshots and assumes the current routes still exist. BASE_URL and BROWSER_CHANNEL override the defaults. Set TEST_UNCONFIGURED to 1 only when email credentials are blank to exercise the valid submission path locally. Update fixture assertions when replacing the content.

## Edit the portfolio

- Edit app/data.ts for education, employment, skills, links and projects. The Entry type accepts logo paths, dates, responsibilities, contributions, technologies and achievements. Use [category, description] pairs in skills and confirm draftSkills before adding them. The current labels express focus areas without proficiency ratings.
- PDFs are excluded from Git. To enable downloads, supply the optional files in public/cv and public/documents using the paths in app/data.ts before building. Missing files hide their links. Files supplied under public are accessible to visitors even when ignored by Git. Add objects with name and url to profile.socials. Omitted values hide the controls.
- Extend the projects array with Item objects. Give each a unique lowercase hyphenated slug, title, summary, category, local image path, tags and featured flag. Use example false for verified work. Add source and demo URLs, shots as a list of public image paths and video as a public MP4 path. Use sections as an ordered object with headings as keys and paragraph strings as values. Include implementation, results, metrics, challenges and lessons only where supported.
- The homepage and galleries automatically hide examples when real entries exist in the corresponding collection. Remove examples before launch to retire direct links too. Examples are marked noindex.
- Original artwork is one level up in homepage img.png. Running node assets.cjs regenerates public/hero.webp and the three sample vector covers. The crop removes the supplied frame. Larger displays upscale the original pixels.
- app/page.tsx contains Introduction and Timeline. app/style.css controls the responsive crop, typography, motion and colors. app/gallery.tsx supplies common previews and filtering.

## Publish an article

Create content/my-topic.md using a unique lowercase filename. Put the cover and any diagrams under public. Start with this front matter and body.

```markdown
---
title: "Article title"
summary: "One sentence about the question answered."
category: "Machine Learning"
date: "2026-12-14"
status: draft
featured: false
image: /signal.svg
---

## First question

Write here. Use $x^2$ for inline math.

![A diagram explaining the method](/signal.svg)

## References

Add descriptive Markdown links here.
```

Use the actual publication date as a quoted ISO string. Use unique plain-text level-two headings for the contents list. GitHub Markdown tables, language-labelled fenced code, and display equations between double dollar signs are supported. See content/similarity.md. Reading time uses 210 words per minute. Drafts are excluded. Use status example for a visible unpublished preview at /blog/my-topic, then set status published for listing under Saad’s name. Restart dev after adding files and rebuild production for every change. Review the detail page, date, image descriptions, code, citations and mobile layout before release. Publishing here only changes the local build.

## Contact and search engines

Create .env.local or configure environment variables on the host. Keep credentials server-side. The form posts JSON to /api/contact. Set CONTACT_TO to the private recipient. For Google Workspace use CONTACT_FROM with the full Google mailbox address and GOOGLE_APP_PASSWORD with a dedicated app password. Alternatively set RESEND_API_KEY and a verified CONTACT_FROM address. Google takes precedence when both are configured. Never commit credentials. With missing values the endpoint returns 503. Success means acceptance by the provider, with no inbox delivery guarantee. No messages are stored locally.

The route checks request origin when supplied, field lengths, email format, body size and a honeypot. Six attempts per minute share one process-local bucket unless TRUST_PROXY=true behind a proxy that overwrites X-Real-IP. Use a shared rate limiter for multiple instances and test sender authentication and delivery before deployment.

Set SITE_URL to the approved HTTPS origin without a trailing slash and rebuild for canonical URLs, social images, LinkedIn sharing, sitemap and crawler access. Crawling is disabled by default. Review indexing and replace all example content before launch.

## Profile images

The contact page uses public/saad.jpg. The empty .photoFrame in app/page.tsx reserves a 4:5 image on the right of About Saad. To fill it, put the new photo in public/about.jpg and replace the empty div with a Next Image using className="photoFrame", src="/about.jpg", width={800}, height={1000} and a descriptive alt. Set object-fit to cover and height to auto in .photoFrame. The current CV is job-specific and excluded from public assets.
