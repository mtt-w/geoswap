import { legalOperator } from './operator'
import type { LegalDocumentContent, LegalInline } from './types'

// Adapted from the Basecamp privacy policy and California notice (see
// legalSource). Describe only what has shipped: when a feature changes what
// GeoSwap collects or who receives it, update the matching section, add any
// new service to `serviceProviders`, and bump `lastUpdated`.

const { legalEntity, privacyEmail, minimumAge } = legalOperator

const runBy = legalEntity ? ` GeoSwap is run by ${legalEntity}.` : ''

const emailUs: LegalInline = {
  text: privacyEmail,
  href: `mailto:${privacyEmail}`
}

export const privacyPolicy: LegalDocumentContent = {
  title: 'GeoSwap Privacy Policy',
  metaTitle: 'Privacy Policy | GeoSwap',
  description:
    'What GeoSwap collects when you use geoswap.io or the browser extension, why, who else sees it, and your rights.',
  subtitle:
    'This policy describes what GeoSwap collects when you use the geoswap.io website and web app, the GeoSwap API or the GeoSwap browser extension, why we collect it, and what you can do about it.',
  effectiveDate: '2026-12-05',
  lastUpdated: '2026-12-06',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      blocks: [
        {
          type: 'paragraph',
          text: 'Your coordinates are your data, not ours. We collect only what we need to run GeoSwap, and we never sell your data.'
        },
        {
          type: 'paragraph',
          text: `This policy covers geoswap.io, the GeoSwap web app, the GeoSwap API and the GeoSwap browser extension for Chrome and Firefox (together, “GeoSwap”, “we” or “us”).${runBy}`
        },
        {
          type: 'paragraph',
          text: 'GeoSwap has no advertising and doesn’t track you across other websites. The website uses Cloudflare Web Analytics, which doesn’t use cookies, to count visits and measure how fast pages load. The extension has no analytics.'
        }
      ]
    },
    {
      id: 'what-we-collect',
      title: 'What we collect and why',
      blocks: [
        {
          type: 'paragraph',
          text: 'Our guiding principle is to collect only what we need. Here’s what that means in practice.'
        }
      ],
      subsections: [
        {
          id: 'coordinates',
          title: 'Coordinates you convert',
          blocks: [
            {
              type: 'paragraph',
              text: 'GeoSwap converts coordinates on your device. When you type or paste coordinates on geoswap.io or in the extension, or convert a file on the Bulk page, your browser does the work and the coordinates aren’t sent to us. The exceptions are:'
            },
            {
              type: 'list',
              items: [
                [
                  { strong: 'Place names (Pro).' },
                  ' When a Pro account looks up where a coordinate is, your browser sends the coordinate to our server, which asks BigDataCloud for the place name. We keep the coordinate, rounded to about 11 meters, and the place name in a shared cache so the next lookup of the same spot doesn’t go to BigDataCloud again. The cache doesn’t record who asked. We also count your lookups each month to apply your plan’s limit.'
                ],
                [
                  { strong: 'Homepage place preview.' },
                  ' When you try the converter on the homepage, coordinates rounded to about 1 kilometer are sent to our server to show the nearest city. These lookups use the same shared cache, with no account attached. Your IP address is used to limit how many lookups each visitor can make, and isn’t stored by us.'
                ],
                [
                  { strong: 'The GeoSwap API.' },
                  ' Files you send to the bulk conversion API are converted in memory and returned to you. We don’t store them.'
                ]
              ]
            }
          ]
        },
        {
          id: 'account',
          title: 'Account information',
          blocks: [
            {
              type: 'paragraph',
              text: 'When you create an account, we ask for your name, email address and a password. We store the password only as a secure hash, never as you typed it. If you sign in with Google instead, Google shares your name, email address and profile picture with us. We don’t keep the tokens Google issues, because we only use Google to sign you in. We also store your plan (Free or Pro), so we know which features you can use, and whether you’ve confirmed your email address.'
            },
            {
              type: 'paragraph',
              text: 'Signed-in accounts save their coordinate preferences, such as coordinate order, precision and output formats, so they’re the same on every device.'
            }
          ]
        },
        {
          id: 'account-emails',
          title: 'Emails we send you',
          blocks: [
            {
              type: 'paragraph',
              text: 'We email you only to run your account: a link to confirm your email address when you create an account with a password, or sign in before you’ve confirmed it; a link to reset your password when you ask for one; links to approve and confirm a change of email address; and a link to confirm that you want to delete your account. Account deletion links expire after 24 hours, and the others after an hour. We don’t send newsletters or marketing email.'
            },
            {
              type: 'paragraph',
              text: 'Cloudflare sends these emails for us, so it receives your name, your email address and the email itself. It keeps a delivery record of each one: the address it went to, its subject and whether it arrived. It also keeps a copy of each email for about 7 days, so we can check how it looked if something goes wrong. If an email to your address bounces or is reported as spam, Cloudflare adds the address to a list so we stop sending to it. Our emails have no tracking pixels, and their links aren’t tracked.'
            }
          ]
        },
        {
          id: 'security-records',
          title: 'Sign-in and security records',
          blocks: [
            {
              type: 'paragraph',
              text: 'Each time you sign in, we record the IP address and browser (user agent) for that session, so we can keep your account secure. To slow down password guessing and other abuse, we count requests to sign-in pages by IP address.'
            }
          ]
        },
        {
          id: 'server-logs',
          title: 'Server logs',
          blocks: [
            {
              type: 'paragraph',
              text: 'Our servers run on Cloudflare, which logs each request to GeoSwap: the address requested, the time and technical details about the connection. We remove the part of each address after “?”, which is where coordinates and the codes in emailed links travel, so neither reaches the logs. When something goes wrong while you’re signed in, the log also records your account ID, so we can find what happened. We use these logs only to find and fix problems, and they’re deleted after 7 days.'
            }
          ]
        },
        {
          id: 'analytics',
          title: 'Website analytics',
          blocks: [
            {
              type: 'paragraph',
              text: 'geoswap.io uses Cloudflare Web Analytics to count page views and measure how quickly pages load. A small script sends Cloudflare the page you visited, without the part of the address after “?”, so coordinates in the address aren’t included. It also sends the page you came from, your browser and device type, and how long the page took to load. Cloudflare works out your country from your connection. The script doesn’t set cookies or use browser storage, and we see only totals, not individual visitors.'
            }
          ]
        },
        {
          id: 'cookies',
          title: 'Cookies and browser storage',
          blocks: [
            {
              type: 'paragraph',
              text: 'GeoSwap uses a small number of first-party cookies and browser storage entries, all needed for the site to work:'
            },
            {
              type: 'list',
              items: [
                [
                  { strong: 'Sign-in cookies' },
                  ' keep you signed in and protect the sign-in process.'
                ],
                [
                  { strong: 'A sidebar cookie' },
                  ' remembers whether you collapsed the app’s sidebar.'
                ],
                [
                  { strong: 'A color mode setting' },
                  ' in your browser’s local storage remembers whether you chose light or dark mode.'
                ]
              ]
            },
            {
              type: 'paragraph',
              text: 'We don’t use advertising or analytics cookies. You can block cookies in your browser settings, but you won’t be able to sign in.'
            }
          ]
        },
        {
          id: 'extension',
          title: 'Browser extension',
          blocks: [
            {
              type: 'paragraph',
              text: 'The extension keeps your settings, the last coordinates you submitted and their results in your browser’s sync storage, so they follow you to other computers where you use the same browser profile. Your browser’s maker (Google for Chrome, Mozilla for Firefox) runs that sync under its own privacy policy. The extension doesn’t send your coordinates to us.'
            },
            {
              type: 'paragraph',
              text: 'The extension asks for one permission, “storage”, which it uses for the settings and results above. It doesn’t read the pages you visit.'
            }
          ]
        },
        {
          id: 'maps',
          title: 'Maps',
          blocks: [
            {
              type: 'paragraph',
              text: 'The maps on geoswap.io and in the extension load from OpenFreeMap. Your browser requests the map images directly from OpenFreeMap, so OpenFreeMap receives your IP address and the area of the map you’re viewing, as with any website your browser loads content from.'
            }
          ]
        },
        {
          id: 'correspondence',
          title: 'Emails you send us',
          blocks: [
            {
              type: 'paragraph',
              text: 'When you email us with a question or to ask for help, we keep that correspondence, including your email address, so we have a history to refer to if you get in touch again.'
            }
          ]
        }
      ]
    },
    {
      id: 'how-we-use',
      title: 'How we use your information',
      blocks: [
        {
          type: 'paragraph',
          text: 'We use the information above to:'
        },
        {
          type: 'list',
          items: [
            'run GeoSwap and the features you ask for;',
            'apply your plan, including Pro features and monthly limits;',
            'keep accounts secure and prevent abuse;',
            'see how many people visit geoswap.io and keep its pages fast;',
            'answer you when you contact us;',
            'meet our legal obligations.'
          ]
        },
        {
          type: 'paragraph',
          text: 'We don’t use your information for advertising, we don’t build profiles of you, and we don’t use your data to train AI models.'
        }
      ]
    },
    {
      id: 'sharing',
      title: 'When we share your information',
      blocks: [],
      subsections: [
        {
          id: 'service-providers',
          title: 'Service providers',
          blocks: [
            {
              type: 'paragraph',
              text: 'We use a few companies to run GeoSwap. They process data on our behalf and only for the purposes below:'
            },
            {
              type: 'services',
              services: [
                {
                  name: 'Cloudflare',
                  entity: 'Cloudflare, Inc.',
                  purpose:
                    'We use Cloudflare to host geoswap.io, run our servers, keep server logs, send account emails, limit abusive traffic and measure site visits and page speed.',
                  privacyUrl: 'https://www.cloudflare.com/privacypolicy/'
                },
                {
                  name: 'PlanetScale',
                  entity: 'PlanetScale, Inc.',
                  purpose:
                    'We use PlanetScale to host our database, which holds accounts, preferences, sign-in records and the place-name cache.',
                  privacyUrl: 'https://planetscale.com/legal/privacy'
                },
                {
                  name: 'Google',
                  entity: 'Google LLC',
                  purpose:
                    'We use Google to let you sign in with your Google account, if you choose to.',
                  privacyUrl: 'https://policies.google.com/privacy'
                },
                {
                  name: 'BigDataCloud',
                  entity: 'BigDataCloud Pty Ltd',
                  purpose:
                    'We use BigDataCloud to find place names for coordinates. It receives coordinates from our server, never your account details or IP address.',
                  privacyUrl: 'https://www.bigdatacloud.com/privacy-policy'
                },
                {
                  name: 'OpenFreeMap',
                  entity: 'Hyperknot Software Kft.',
                  purpose:
                    'We use OpenFreeMap to provide map images, which your browser loads directly. Map data © OpenStreetMap contributors.',
                  privacyUrl: 'https://openfreemap.org/privacy/'
                },
                {
                  name: 'Zoho Mail',
                  entity: 'Zoho Corporation',
                  purpose:
                    'We use Zoho Mail to receive and answer email sent to us.',
                  privacyUrl: 'https://www.zoho.com/privacy.html'
                }
              ]
            }
          ]
        },
        {
          id: 'legal-requests',
          title: 'When required by law',
          blocks: [
            {
              type: 'paragraph',
              text: 'We don’t hand over user data to government authorities unless we’re compelled to by legal process, such as a warrant, subpoena or court order, or in an emergency involving a risk of serious harm. Where the law allows, we’ll tell you before we disclose your data.'
            }
          ]
        },
        {
          id: 'business-transfers',
          title: 'If GeoSwap changes hands',
          blocks: [
            {
              type: 'paragraph',
              text: 'If GeoSwap is sold or merged with another business, we’ll tell you before any of your personal information is transferred or becomes subject to a different privacy policy.'
            }
          ]
        },
        {
          id: 'no-sale',
          title: 'No sale of your information',
          blocks: [
            {
              type: 'paragraph',
              text: 'We have never sold or shared your personal information for advertising, and we never will.'
            }
          ]
        }
      ]
    },
    {
      id: 'your-rights',
      title: 'Your rights',
      blocks: [
        {
          type: 'paragraph',
          text: 'We give everyone the same rights over their data, wherever they live. You have the right to:'
        },
        {
          type: 'list',
          items: [
            [
              { strong: 'Know' },
              ' what we collect and how we use it, which this policy describes.'
            ],
            [
              { strong: 'Access' },
              ' the personal information we hold about you.'
            ],
            [{ strong: 'Correct' }, ' information that’s wrong.'],
            [
              { strong: 'Delete' },
              ' your information. Deleting it closes your account, because GeoSwap can’t run an account without it.'
            ],
            [
              { strong: 'Take it with you' },
              ', receiving your information in a format you can move to another service.'
            ],
            [
              { strong: 'Object to or restrict' },
              ' how we use your information.'
            ],
            [
              { strong: 'Equal treatment.' },
              ' We won’t charge you more or give you worse service for using these rights.'
            ],
            [
              { strong: 'Complain' },
              ' to a data protection authority. In the EU or UK, that’s your local supervisory authority.'
            ]
          ]
        },
        {
          type: 'paragraph',
          text: [
            'You can do most of this yourself on your account page: change your name, email address and password, connect or disconnect Google, download your data as a JSON file, and delete your account. You can change your preferences in the web app too. For anything else, email us at ',
            emailUs,
            '. We’ll answer within 30 days. We may need to confirm that you own the account first, usually by replying from the account’s email address. If someone asks on your behalf, we need your signed, written permission.'
          ]
        },
        {
          type: 'paragraph',
          text: 'To remove what the extension stores, uninstall it, or clear your browser’s synced data.'
        }
      ],
      subsections: [
        {
          id: 'legal-bases',
          title: 'Legal bases (EU and UK)',
          blocks: [
            {
              type: 'paragraph',
              text: 'We use your account information, preferences and place-name lookups to provide the service you signed up for. We keep sign-in records, request counts, server logs and website analytics because we have a legitimate interest in keeping GeoSwap secure, working and fast. Where we ask for your consent, you can withdraw it at any time.'
            }
          ]
        },
        {
          id: 'california',
          title: 'California residents',
          blocks: [
            {
              type: 'paragraph',
              text: 'California law asks us to describe what we collect in its terms. In the past 12 months we have collected:'
            },
            {
              type: 'list',
              items: [
                [{ strong: 'Identifiers:' }, ' your name and email address.'],
                [
                  { strong: 'Login information:' },
                  ' your password hash and the session tokens that keep you signed in.'
                ],
                [
                  { strong: 'Internet and device information:' },
                  ' IP addresses, browser details, server logs and website analytics.'
                ],
                [
                  { strong: 'Location information:' },
                  ' coordinates you choose to look up. These are places you ask about, which may or may not be where you are.'
                ],
                [
                  { strong: 'Other information you give us:' },
                  ' preferences and emails.'
                ]
              ]
            },
            {
              type: 'paragraph',
              text: 'We use this information for the purposes in “How we use your information”, and disclose it only to the service providers and in the cases listed in “When we share your information”. We don’t sell or share personal information as California law defines those terms, and haven’t in the past 12 months. We don’t use sensitive personal information for anything you could opt out of, and we don’t share personal information with third parties for their own direct marketing.'
            }
          ]
        }
      ]
    },
    {
      id: 'retention',
      title: 'How long we keep your information',
      blocks: [
        {
          type: 'paragraph',
          text: 'We keep information only as long as we need it:'
        },
        {
          type: 'list',
          items: [
            [
              {
                strong:
                  'Account information, preferences, lookup counts and sign-in records:'
              },
              ' for as long as your account exists. When you delete your account, they’re deleted at once.'
            ],
            [
              { strong: 'Place-name cache:' },
              ' coordinates and place names with no account attached. Entries are refreshed after 180 days.'
            ],
            [
              { strong: 'Request counts for abuse prevention:' },
              ' one short-lived counter per IP address, replaced as new requests arrive.'
            ],
            [{ strong: 'Server logs:' }, ' deleted after 7 days.'],
            [
              { strong: 'Email delivery records:' },
              ' kept by Cloudflare for up to 30 days. Copies of the emails themselves are deleted after about 7 days. An address on the list of addresses we can’t email stays there until the entry expires or we remove it.'
            ],
            [
              { strong: 'Website analytics:' },
              ' kept by Cloudflare for up to six months, reduced to a sample after 7 days.'
            ],
            [
              { strong: 'Emails you send us:' },
              ' for as long as we need them to help you.'
            ]
          ]
        },
        {
          type: 'paragraph',
          text: 'Copies of deleted data can stay in our database provider’s encrypted backups until those backups expire, after a limited time. We may keep information longer when the law requires it or to resolve disputes.'
        }
      ]
    },
    {
      id: 'security',
      title: 'How we secure your data',
      blocks: [
        {
          type: 'paragraph',
          text: 'All data is encrypted in transit between your browser and our servers. Our database is encrypted at rest, passwords are stored only as secure hashes, and access to production systems is limited to the people who run GeoSwap. No system is perfectly secure, but we work to protect your information and will tell you if a breach affects it.'
        }
      ]
    },
    {
      id: 'international',
      title: 'Where your data is processed',
      blocks: [
        {
          type: 'paragraph',
          text: 'GeoSwap is run from the United States. Our service providers may process your data in the United States and other countries. If you’re in the EU, UK or elsewhere outside the US, your information will be transferred to and processed in the United States.'
        }
      ]
    },
    {
      id: 'children',
      title: 'Children',
      blocks: [
        {
          type: 'paragraph',
          text: `You must be at least ${minimumAge} to create a GeoSwap account. We don’t knowingly collect personal information from anyone younger. If you believe a child has given us their information, email us and we’ll delete it.`
        }
      ]
    },
    {
      id: 'do-not-track',
      title: 'Do Not Track',
      blocks: [
        {
          type: 'paragraph',
          text: 'GeoSwap doesn’t track you across other websites, so it treats every visit the same whether or not your browser sends a Do Not Track signal.'
        }
      ]
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      blocks: [
        {
          type: 'paragraph',
          text: 'GeoSwap is still adding features, especially for Pro, and we update this policy whenever one changes what we collect or who receives it. Each update changes the “Last updated” date at the top of this page. If a change significantly affects how we handle your information, we’ll also tell signed-in users by email or in the app before it takes effect.'
        }
      ]
    },
    {
      id: 'contact',
      title: 'Contact us',
      blocks: [
        {
          type: 'paragraph',
          text: [
            'Questions, requests or concerns about this policy or your data? Email us at ',
            emailUs,
            '.'
          ]
        }
      ]
    }
  ]
}
