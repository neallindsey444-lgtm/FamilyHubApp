# Getting Kinly onto the family's phones

Four free-or-cheap accounts for Android, done in this order, then one for iPhones. Each one can be done from a phone browser.
**Never paste passwords or secret keys into a chat.** Where Claude needs a key, it opens a secure form instead.

## 1. Supabase: the shared family database (free)

1. Go to **supabase.com**, sign up, and choose **New project**.
2. Name it `kinly`, choose a strong database password (save it in your password manager) and pick the **London** region (or the closest to you).
3. When it's ready, open **Project Settings → API** and note:
   - the **Project URL** (looks like `https://abcd1234.supabase.co`)
   - the **anon / publishable** key. This one is safe to share: it goes inside the app.
   - **Never share the `service_role` / secret key.**
4. To let Claude do the database setup for you: open **Account → Access Tokens**, create a token called `claude-setup`, and enter it in the secure form Claude shows you. You can delete the token afterwards.

Claude then runs the database setup (`supabase/migrations/`), sets the sign-in email to include a 6-digit code, and deploys the notification function.

### Sign-in emails, through Gmail (free)

Supabase's own email sender only reaches people on your Supabase account, so family sign-in codes are sent through Gmail.

1. The Gmail account needs **2-Step Verification** on. Then open **myaccount.google.com/apppasswords**, create one called `Kinly` and copy the 16-letter password.
2. In Supabase open **Authentication → Emails → SMTP Settings**, turn on **custom SMTP** and enter: sender email and username = the Gmail address, sender name = `Kinly`, host = `smtp.gmail.com`, port = `465`, password = the 16 letters without spaces.
3. Save. Claude then sets the email to show the 6-digit code.

## 2. Expo: builds the app (free)

1. Go to **expo.dev** and sign up.
2. Open **Account settings → Access tokens**, create a token called `kinly-builds`, and enter it in the secure form Claude shows you.

Claude then creates the Kinly project and builds the Play Store version. Expo keeps the app's signing key safe on its servers.

## 3. Firebase: notifications to other phones (free)

Needed so that, for example, tagging Dad in a shopping item pings Dad's phone.

1. Go to **console.firebase.google.com**, sign in with your Google account and **Create a project** called `kinly` (Google Analytics: off).
2. Choose **Add app → Android**, enter the package name **`app.kinly.family`**, and register it.
3. Download **google-services.json** and send that file to Claude. It isn't secret.
4. In **Project settings → Service accounts**, choose **Generate new private key**. This file **is** secret: don't send it to Claude.
   Instead, on **expo.dev → kinly project → Credentials → Android → FCM V1 service account key**, upload it there.

## 4. Google Play Console: private family listing (about £20, paid once)

1. Go to **play.google.com/console**, create a **personal** developer account and pay the fee.
2. Google asks for ID verification. This can take a few days.
3. Choose **Create app**: name **Kinly**, type **App**, **Free**.
4. Go to **Testing → Internal testing → Testers**, create a list called `Family`, and add everyone's Google account email.
5. If Google asks about the **location foreground service**, choose location sharing started by the user: family members choose to share their live location, and a notification shows while it's on.
6. Upload the `.aab` file Claude gives you to a new internal testing release. Google requires the first upload to be done by hand.
7. Complete **App content → Content rating**. Family Link can block an app with no rating on a child's phone.
8. Send the **opt-in link** to the family. They tap it, accept, and install Kinly from the Play Store. Updates then arrive automatically.

Store listing bits are ready in `store/`: the 512×512 icon and the 1024×500 banner. The privacy policy link is
`https://github.com/neallindsey444-lgtm/FamilyHubApp/blob/claude/family-hub-app/PRIVACY.md`.

## 5. iPhones: Apple Developer Program (99 US dollars a year; Apple shows the price in pounds)

1. On an iPhone or a browser, go to **developer.apple.com/programs/enroll** and sign in with your own Apple Account. It needs two-factor authentication.
2. Enrol as an **Individual**, using your legal name, and pay.
3. Once Apple confirms, tell Claude. The app is then built with Expo, and each iPhone is registered once and installs Kinly from a link (Apple calls this Ad Hoc). No TestFlight and no App Store review.

Family-only apps aren't what Apple's App Store is for, so a normal listing would mean opening Kinly to other families.

## Updates

`scripts/publish-update.sh "What changed"` sends a new version to every phone, Android and iPhone. Each phone downloads it by itself and uses it the next time Kinly starts. The bottom of **More → Family & theme** shows which version a phone has.

A new install is only needed when the app's libraries, permissions or icon change, and about once a year on iPhones.
