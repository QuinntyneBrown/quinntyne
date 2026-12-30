# Spin · 123 / epic 120

[J62](../../../journeys.md#j62) starts at 0% on this base with three days estimated.
[L1-022](../../../specs/L1.md#l1-022) covers the path from pairing through a repeat ride.
The [interactive design](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY) covers pairing through results. See the [responsive state sheet](../../../mocks/spin/index.html).

| Criterion | Acceptance and design |
|---|---|
| [L2-082](../../../specs/L2.md#l2-082) | Connect Bike offers a user-initiated FTMS picker and a simulator with no Bluetooth access. Subscribe before requesting control. Keep range values in raw tenths and serialize writes until matching success. Reject truncated frames. |
| [L2-083](../../../specs/L2.md#l2-083) | The Class presents one configurable interval plan, a coach with optional video and a speed-driven sunset road with optional audio. Object URLs belong to the view and require blob media in the host CSP. |
| [L2-084](../../../specs/L2.md#l2-084) | Class Ride derives targets from elapsed active time. Integrate watts once per active second. Freeze on pause or link loss. Reconnect or simulate before resuming. Finish and leave drain the last commanded level to four before disconnecting. |
| [L2-085](../../../specs/L2.md#l2-085) | Class Done displays output and a device-local record. Validate three numbers, retain no samples or media, warn on persistence failure. |

Use shared paper, ink, line, ember and font tokens. The interval profile uses duration for width and level for height. Keep controls in document order when the two-column layout stacks. Test keyboard access, dark and light schemes at 390 and 1366 pixels and static scenery under reduced motion. A browser closing abruptly cannot promise delivery of Bluetooth commands.
