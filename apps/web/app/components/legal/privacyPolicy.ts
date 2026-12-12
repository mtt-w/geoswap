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
    'This policy describes what GeoSwap handles when you use the geoswap.io website and the GeoSwap browser extension, what data leaves your device, and your rights.',
  effectiveDate: '2026-12-05',
  lastUpdated: '2026-12-11',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      blocks: [
        {
          type: 'paragraph',
          text: 'Your coordinates are your data, not ours. GeoSwap has no user accounts, runs coordinate conversions on your device, and never sells your data.'
        },
        {
          type: 'paragraph',
          text: `This policy covers geoswap.io and the GeoSwap browser extension for Chrome and Firefox (together, “GeoSwap”, “we” or “us”).${runBy}`
        },
        {
          type: 'paragraph',
          text: 'GeoSwap has no advertising and doesn’t track you across other websites. The website uses Cloudflare Web Analytics, which doesn’t use cookies, to count visits and measure how fast pages load. The extension has no analytics.'
        }
      ]
    },
    {
      id: 'what-we-collect',
      title: 'What we handle and why',
      blocks: [
        {
          type: 'paragraph',
          text: 'Our guiding principle is to collect as little as possible and keep coordinate work on your device. Here’s how each part of GeoSwap works in practice.'
        }
      ],
      subsections: [
        {
          id: 'coordinates',
          title: 'Coordinates and files you convert',
          blocks: [
            {
              type: 'paragraph',
              text: 'GeoSwap converts coordinates on your device. When you type or paste coordinates on geoswap.io or in the extension, or convert a CSV, TXT or GeoJSON file on the Bulk page, your browser does the work (using a background Web Worker for bulk files). Neither your single coordinates nor your uploaded files are sent to our servers.'
            },
            {
              type: 'paragraph',
              text: 'The country, sea or ocean shown for each reading is also worked out locally on your device without any network lookup.'
            }
          ]
        },
        {
          id: 'server-logs',
          title: 'Server logs',
          blocks: [
            {
              type: 'paragraph',
              text: 'geoswap.io is hosted on Cloudflare, which logs each HTTP request: the path requested, the time and technical details about the connection. We configure Cloudflare to strip the query string after “?”, where coordinates passed in a /convert link (such as ?q=…) appear, so those coordinates stay out of logs and traces. We use these logs only to keep the site reliable and fix problems, and they’re deleted after 7 days.'
            }
          ]
        },
        {
          id: 'analytics',
          title: 'Website analytics',
          blocks: [
            {
              type: 'paragraph',
              text: 'geoswap.io uses Cloudflare Web Analytics to count page views and measure how quickly pages load. A small script sends Cloudflare the path of the page you visited without the query string after “?”, so coordinates in the address aren’t included. It also sends the page you came from, your browser and device type, and how long the page took to load. Cloudflare works out your country from your connection. The script doesn’t set cookies or use browser storage, and we see only totals, not individual visitors.'
            }
          ]
        },
        {
          id: 'browser-storage',
          title: 'Browser storage (website)',
          blocks: [
            {
              type: 'paragraph',
              text: 'GeoSwap sets no cookies on geoswap.io. Your browser stores two settings locally on your device using localStorage:'
            },
            {
              type: 'list',
              items: [
                [
                  { strong: 'Coordinate preferences' },
                  ' remember your chosen axis order, precision, visible output formats, decimal padding, altitude setting and map projections.'
                ],
                [
                  { strong: 'Color mode' },
                  ' remembers whether you chose light or dark mode.'
                ]
              ]
            },
            {
              type: 'paragraph',
              text: 'These preferences stay in your browser and aren’t sent to our servers.'
            }
          ]
        },
        {
          id: 'extension',
          title: 'Browser extension',
          blocks: [
            {
              type: 'paragraph',
              text: 'The extension keeps your preferences, the last coordinates you submitted and their results in your browser’s sync storage, so they follow you to other computers where you use the same browser profile. Your browser’s maker (Google for Chrome, Mozilla for Firefox) runs that sync under its own privacy policy. The extension doesn’t send your coordinates to us.'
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
              text: 'The maps on geoswap.io and in the extension load tiles and styles from OpenFreeMap. Your browser requests map tiles directly from OpenFreeMap, so OpenFreeMap receives your IP address and the area of the map you’re viewing, as with any website your browser loads content from.'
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
          text: 'We use the limited operational information above to:'
        },
        {
          type: 'list',
          items: [
            'serve geoswap.io and keep its pages fast and reliable;',
            'see aggregated traffic totals through Cloudflare Web Analytics;',
            'answer you when you contact us by email;',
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
              text: 'We use a small set of providers to host geoswap.io, serve map tiles and handle email:'
            },
            {
              type: 'services',
              services: [
                {
                  name: 'Cloudflare',
                  entity: 'Cloudflare, Inc.',
                  purpose:
                    'We use Cloudflare to host geoswap.io, run our edge Worker, keep short-lived server logs, protect the site and measure page views and load times.',
                  privacyUrl: 'https://www.cloudflare.com/privacypolicy/'
                },
                {
                  name: 'OpenFreeMap',
                  entity: 'Hyperknot Software Kft.',
                  purpose:
                    'We use OpenFreeMap to provide map tiles, which your browser loads directly. Map data © OpenStreetMap contributors.',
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
              text: 'We don’t hand over data to government authorities unless we’re compelled to by legal process, such as a warrant, subpoena or court order, or in an emergency involving a risk of serious harm. Where the law allows, we’ll tell you before we disclose anything.'
            }
          ]
        },
        {
          id: 'business-transfers',
          title: 'If GeoSwap changes hands',
          blocks: [
            {
              type: 'paragraph',
              text: 'If GeoSwap is transferred to another maintainer or business, we’ll post notice on geoswap.io before any personal information we hold (such as support emails) becomes subject to a different privacy policy.'
            }
          ]
        },
        {
          id: 'no-sale',
          title: 'No sale of your information',
          blocks: [
            {
              type: 'paragraph',
              text: 'We have never sold or shared personal information for advertising, and we never will.'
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
          text: 'Because GeoSwap has no user accounts and keeps preferences and conversions on your device, most data stays under your own control. To the extent we hold personal information about you (such as support emails you sent us), we give everyone the same rights wherever they live:'
        },
        {
          type: 'list',
          items: [
            [
              { strong: 'Know' },
              ' what we handle and how we use it, which this policy describes.'
            ],
            [
              { strong: 'Access' },
              ' copies of any correspondence or personal information we hold about you.'
            ],
            [{ strong: 'Correct' }, ' information that’s wrong.'],
            [{ strong: 'Delete' }, ' correspondence or information we hold.'],
            [
              { strong: 'Object to or restrict' },
              ' how we process your information.'
            ],
            [
              { strong: 'Equal treatment.' },
              ' We won’t charge you or give you worse service for using these rights.'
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
            'To exercise any of these rights for emails or other correspondence, email us at ',
            emailUs,
            '. We’ll answer within 30 days. If someone asks on your behalf, we need your signed, written permission.'
          ]
        },
        {
          type: 'paragraph',
          text: 'To remove website preferences, clear site data for geoswap.io in your browser. To remove what the extension stores, uninstall it or clear your browser’s synced extension storage.'
        }
      ],
      subsections: [
        {
          id: 'legal-bases',
          title: 'Legal bases (EU and UK)',
          blocks: [
            {
              type: 'paragraph',
              text: 'We process server logs and cookieless website analytics under our legitimate interest in keeping geoswap.io reliable, secure and fast, and process correspondence you send us so we can respond to your requests.'
            }
          ]
        },
        {
          id: 'california',
          title: 'California residents',
          blocks: [
            {
              type: 'paragraph',
              text: 'California law asks us to describe what categories of personal information may be processed in its terms. When you use geoswap.io or email us, the service providers listed above or GeoSwap may process:'
            },
            {
              type: 'list',
              items: [
                [
                  { strong: 'Identifiers:' },
                  ' your email address if you write to us, and IP address in Cloudflare’s short-lived connection logs or direct map tile requests to OpenFreeMap.'
                ],
                [
                  { strong: 'Internet and device information:' },
                  ' browser and device details in server logs and aggregated analytics.'
                ]
              ]
            },
            {
              type: 'paragraph',
              text: 'We use this information only for the purposes in “How we use your information”, and disclose it only as described in “When we share your information”. We don’t sell or share personal information as California law defines those terms, don’t use sensitive personal information for anything you could opt out of, and don’t share personal information with third parties for their own direct marketing.'
            }
          ]
        }
      ]
    },
    {
      id: 'retention',
      title: 'How long we keep information',
      blocks: [
        {
          type: 'paragraph',
          text: 'We don’t run a database of user accounts or coordinates, and keep operational records only briefly:'
        },
        {
          type: 'list',
          items: [
            [{ strong: 'Server logs:' }, ' deleted after 7 days.'],
            [
              { strong: 'Website analytics:' },
              ' kept by Cloudflare as aggregated totals for up to six months (sampled after 7 days), without cookies or personal identifiers.'
            ],
            [
              { strong: 'Emails you send us:' },
              ' kept for as long as we need them to help you, or until you ask us to delete them.'
            ]
          ]
        }
      ]
    },
    {
      id: 'security',
      title: 'How we secure your data',
      blocks: [
        {
          type: 'paragraph',
          text: 'Connections to geoswap.io are encrypted in transit over HTTPS, and coordinates stay on your device rather than in a hosted database. No system is perfectly secure, and we work to keep geoswap.io and our support inbox protected.'
        }
      ]
    },
    {
      id: 'international',
      title: 'Where data is processed',
      blocks: [
        {
          type: 'paragraph',
          text: 'GeoSwap is run from the United States, and our service providers operate global networks including servers in the United States and other countries.'
        }
      ]
    },
    {
      id: 'children',
      title: 'Children',
      blocks: [
        {
          type: 'paragraph',
          text: `GeoSwap isn’t directed to anyone under the age of ${minimumAge}, and we don’t knowingly collect personal information from children under ${minimumAge}. If you’re not at least ${minimumAge} years old, please don’t email personal information to us. If you believe a child has given us personal information, email us and we’ll delete it.`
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
          text: 'We update this policy whenever a feature changes what GeoSwap collects or who receives it. Each update changes the “Last updated” date at the top of this page.'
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
            'Questions, requests or concerns about this policy? Email us at ',
            emailUs,
            '.'
          ]
        }
      ]
    }
  ]
}
