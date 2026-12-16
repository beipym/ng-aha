eTLD+1 means “the public suffix, plus one piece immediately to its left.” The +1 is one dot-separated piece, not one character.

Take shop.example.co.uk:

                                                                    text

shop . example . co.uk
└─────────────┘ eTLD+1 = example.co.uk
└───┘ eTLD = co.uk

Aha #1: Start from the right, but don’t assume the suffix is just the last piece. For shop.example.com, the public suffix is com. For shop.example.co.uk, it’s co.uk. The Public Suffix List tells the browser where that boundary is. The browser doesn’t strip off co.uk; it keeps it and adds example.

Aha #2: “Same site” doesn’t mean “same origin.” https://shop.example.co.uk and https://api.example.co.uk have different hostnames, so they’re different origins. But they share the scheme (https) and eTLD+1 (example.co.uk), so they’re the same site. That’s the “site” in SameSite cookies.

Think of co.uk as the street, example.co.uk as the building, and shop and api as different apartments. Same building, different doors.
