# ZTE MC888A: No-IP DDNS password rejected

## Symptom

The Hub rejects a valid No-IP password with:

> Your new password must be at least 8 characters with upper cace letters and digits.

Its browser-side rule only permits uppercase letters and digits. This fix removes that rule from the two DDNS password fields, keeping other checks and No-IP authentication intact.

## Applies to

- **Router:** Three UK ZTE MC888A.
- **Firmware:** BD_H3GUKMC888AV1.0.0B05.
- **Setup:** authenticated DDNS Settings page; DDNS enabled; no-ip.com selected.
- **Verified:** 3 December 2026.

No installation or firmware change is needed.

## Use

**With an agent:** give it this folder and ask:

> Read the README and script. Check my Hub and DDNS page against the documented conditions, then help me apply and verify the fix. Keep passwords in their normal fields without displaying or logging them. Explain any step I need to do myself, and show me how to undo the temporary change.

**By yourself:**

1. Open your Hub's DDNS Settings. Select **Automatic**, choose **no-ip.com**, and fill in your existing credentials and hostname.
2. Copy [zte-mc888a-noip-ddns.js](zte-mc888a-noip-ddns.js) into the browser's developer console on that page. Loading it only inspects the form; expect **ready**.
3. Run:

~~~javascript
zteDdnsWorkaround.apply();
~~~

4. Expect **applied**, then click the Hub's normal **Apply** button to save and start the DDNS update.

If the helper reports a refusal or mixed rules, inspect the page instead of forcing it. The script does not read password values, make network requests, or submit the form.

## Verify

Check **DDNS Status: Successful**. From the Hub's internet connection, compare public DNS with your public IPv4; replace the example hostname:

~~~bash
dig @1.1.1.1 home.example.net A +short
curl -4 https://api.ipify.org
~~~

Use a connection without a VPN or proxy that changes the exit address. DNS caches may delay an updated result.

The core rule removal worked on the real Hub: configuration survived a page refresh and public DNS matched the independently checked public IPv4. The packaged helper's guards and undo behavior were tested locally.

## Undo

Before submitting, restore the original form rule:

~~~javascript
zteDdnsWorkaround.restore();
~~~

Reloading the page also removes the temporary change. Neither operation reverses settings already saved to the Hub. Saving DDNS settings again may require repeating the workaround.

## Not tested

- Other models or firmware.
- Hub reboots and automatic updates after an actual WAN IP change.
- Complete inbound access through router NAT and firewalls. Working DDNS does not establish that.

[Prior report of this bug](https://community.three.co.uk/t5/Broadband/DDNS-settings-not-working-on-ZTE-MC888A/m-p/63849) · [Repository](../../)
