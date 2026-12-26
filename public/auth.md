# ICFC auth.md

This file tells AI agents how to access https://icfc.com.sg, the website of ICFC Pte Ltd (Singapore, UEN 201402439E).

**No registration is needed, and none is offered.** All content on this website is public. There are no agent accounts, API keys, access tokens or OAuth endpoints.

## Audience

AI agents and assistants reading this website for a person or organisation, for example to find out about ICFC's audit, consulting and training services.

## Registration and provisioning

- Registration endpoint: none. Do not try to register, and do not guess endpoints such as `/agent/auth` or `/agent/identity`.
- Provisioning endpoint: none. Credentials are not issued to agents automatically or on request.
- OAuth metadata: not published, because this website has no authorization server or protected API.

## Supported access methods

| Method | Supported | How to use it |
| --- | --- | --- |
| Public access without credentials | Yes | Send ordinary HTTPS `GET` requests |
| ID-JAG identity assertion | No | |
| Verified email | No | |
| Anonymous registration (issued credential) | No | |
| API key or OAuth bearer token | No | |

## Credential use

Do not send an `Authorization` header, API key, password or user token to this website. None is needed to read it.

## Where to start

- [Site overview for agents](https://icfc.com.sg/llms.txt)
- [Sitemap](https://icfc.com.sg/sitemap.xml)
- [Crawling rules](https://icfc.com.sg/robots.txt)
- [Services](https://icfc.com.sg/services)
- [Training](https://icfc.com.sg/training)

## Enquiries and personal data

The website's forms are for people and are not an agent API. Submitting one sends personal data to ICFC and can record consent choices. Point the person to the [contact page](https://icfc.com.sg/contact-us) so they can review the [privacy policy](https://icfc.com.sg/privacy-policy) and submit it themselves. Do not submit test or automated enquiries.

## Online courses

Online courses are on a separate website, [icfc.digital](https://icfc.digital/lms/courses). This file does not cover access to it.

## Contact

Questions about agent access: admin@icfc.com.sg
