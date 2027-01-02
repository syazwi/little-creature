# Little Creature: Play Console answers

These are the answers for **Play Console → Policy and programs → App content**, plus the steps to get from the first upload to a public release. They describe the game as of v3.127.0 (checked on 2027-01-02). They are a careful reading of Google's rules, not legal advice. If Google asks something different, answer from the facts in the privacy policy (`privacy.html`).

## Facts behind every answer

- No account, no ads, no analytics, no in-app purchases. No third-party SDKs: Phaser and PeerJS are bundled in the app.
- Saves stay in the app's storage on the phone. So does a short list of the last ten errors (since v3.127), which the game never sends anywhere.
- **Microphone** (`RECORD_AUDIO`): only in Chapter 17, after the player agrees. The game measures loudness on the phone and never records, stores or sends audio. Tapping the words works without it.
- **Internet:** only for co-op (Play with Friends), Gelanggang Rimba duels and Lima Pendekar rooms (5v5 with friends). The public PeerJS server introduces players who share a room code. Game data then goes peer-to-peer, encrypted end to end by WebRTC (DTLS), or through PeerJS's relay, which can't read it either. What is sent: the player's nickname, character look, positions, shared-farm actions and gifts. There is no text chat. The developer receives nothing.
- **Friends (v3.46):** each device makes a random friend code, not tied to a name, phone or account. The friends list (names, codes, and a secret per friendship) stays on the phone. While the game is open, if "Show me online to friends" is on and the player has friends (or the Friends screen is open, or they're playing online), the game registers its friend code with the PeerJS server so friends can find it. The server holds the code only while connected. Requests need the other player's yes. There is no chat, and players can remove or block anyone. Since v3.86 friends and people in the same 5v5 room also see each other's look, MVP badges and match counts, sent directly between the games, never to a server of ours.
- **Vibration** (`VIBRATE`, since v3.104): short pulses for heavy hits in the 5v5. It is a normal permission that needs no declaration, and players can switch it off.
- The Play build never checks GitHub for updates (`src/store-play.js`).

## App content

| Form | Answer |
|---|---|
| Privacy policy | `https://syazwi.github.io/little-creature/privacy.html` |
| Ads | **No**, my app does not contain ads |
| App access | **All functionality is available without special access** |
| Advertising ID | **No** (the app doesn't use it, and the manifest has no `AD_ID` permission) |
| Government app | No |
| Financial features | My app doesn't provide any financial features |
| Health | No health features |
| News app | No |

### Data safety

**Does your app collect or share any of the required user data types? → No.**

Why that is accurate:
- **Audio** never leaves the phone. Google: data that is only processed on the device is not "collected".
- **Co-op data** (nickname, game actions) goes from player to player, end-to-end encrypted. Google: data sent off the device but readable only by the sender and recipient, because of end-to-end encryption, doesn't need to be disclosed.
- **Saves** and the **friends list** never leave the phone.
- **The friend code** is a random app-made ID. The PeerJS server only keeps it in memory while the game is connected, to route friends' connections. Google calls that "processed ephemerally", and such data isn't shown on the store page.

The form will then show "No data collected" and "No data shared".

If you'd rather be extra careful about the friend code, declare it instead:
- **Device or other IDs:** Collected. Not shared.
- **Processed ephemerally:** Yes.
- **Required or optional:** Optional (players can turn off "Show me online to friends").
- **Purpose:** App functionality.

Either answer matches what the game does.

### Content rating (IARC questionnaire)

- **Category:** Game (not "Social or communication").
- **Violence:** Yes, fantasy or cartoon violence. You fight creatures, shadows and a few human foes (duels, soldiers, thieves). There is no blood or gore, defeated humans give up or fall into the water, and no animal is killed.
- **Fear or horror:** Yes. Ghosts, a pontianak chapter, a haunted mine, and jump scares, which a setting can soften.
- **Sexual content, nudity:** No.
- **Bad language:** No.
- **Drugs, alcohol, tobacco:** No. The jamu in the game are herbal tonics.
- **Gambling:** No. There's no real or simulated betting.
- **Users can interact or exchange content:** Yes. Online play with friends who share a code shows each other's nickname and actions. Friends (added only by code, with the other player's yes) can see when each other's game is open, see each other's look, 5v5 badges and match counts, and send invites. There is no chat, no voice and no sharing of photos or media.
- **Shares the user's location:** No. **Digital purchases:** No.

Expect roughly PEGI 7 to 12 and ESRB Everyone 10+, mostly because of the horror chapters.

### Target audience and content

This is your call. My recommendation for the first release is **13 and over** (13–15, 16–17, 18+):
- If you include any age under 13, the **Families policy** applies. That brings a stricter review of the online play (the PeerJS server sees IP addresses) and of the horror chapters, and can mean extra changes before approval.
- Google then asks whether the listing "could unintentionally appeal to children". The cute pixel art might, so answer honestly. Google may review it.
- You can widen the age groups in a later release.

## Release steps

1. **Create the app.** Name: Little Creature. Default language: English. Type: Game. Price: Free.
2. **App signing (do this before the first upload).** Under **Test and release → App integrity → App signing**, choose to **use your own key** and upload the existing key from `android/keystore/littlecreature.jks`. The Console shows the exact command, using Google's PEPK tool. That keeps the Play app and the GitHub APK on the same key, so players can switch without losing their farm. If you let Google make a new key, anyone moving from the GitHub APK must uninstall first, and that deletes their saves. Never share or lose the keystore.
3. **Internal testing first.** Upload `play/LittleCreature.aab` to **Internal testing**, add yourself as a tester, and install it from the Play link on your phone. This is the real-phone test, and internal testing has no 14-day wait. Check that the game starts, saves, and Chapter 17 asks for the microphone, and that co-op connects.
4. **Closed test.** A new personal developer account must run a closed test with **at least 12 testers opted in for 14 days in a row** before it can apply for production. Create a closed track, upload the same bundle, and share the opt-in link (a Google Group is the easiest list).
5. **Apply for production** from the Dashboard once the 14 days are up, answering Google's questions about the test.
6. **Every later update:** bump `versionCode`, build with `.\tools\build.ps1 -Play`, upload the new `play/LittleCreature.aab`.
