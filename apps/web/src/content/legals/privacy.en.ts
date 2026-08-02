export const content = `# Privacy Policy

**Last updated: August 3, 2026**

working.cv (hereinafter "the Site") complies with applicable laws including the Personal Information Protection Act and considers the protection of users' personal information to be of great importance. This Privacy Policy describes how personal information may be processed during the use of the Site.

## 1. Personal Information Collected and Collection Methods

The Site collects the following personal information through social login (OAuth):

- **Required items**: Name, email address, profile image (if provided)
- **Collection method**: Automatic collection through third-party OAuth authentication via Google, Discord, Apple, LinkedIn, X, etc.

Information directly entered by users during the use of the Service (CV content, username, etc.) is also collected and stored. Private CV content is encrypted in the browser before it is stored in the service database. The document key is stored on the user's device. When account recovery is available, the browser also sends that document key to the authenticated API, which encrypts it with a service-managed recovery key and stores the encrypted key wrapper. During signed-in recovery, the API decrypts the wrapper and returns the document key to the user's browser. This means the service operator can recover a document key when it has both the service-managed recovery key and the stored database records. If account recovery is unavailable and the device key is lost, the private CV cannot be opened on that device.

## 2. Purpose of Collection and Use of Personal Information

The collected personal information is used for the following purposes:

- **Account management**: User identification, login authentication, account management
- **Service provision**: Resume creation, editing, and publication features
- **Publication**: A separate readable public CV snapshot is stored when the user explicitly publishes a CV. Private edits do not update that snapshot until the user publishes again.
- **Service improvement**: Usage statistics analysis and service quality enhancement

## 3. Retention and Use Period of Personal Information

Users' personal information is retained and used during the period of service use and is destroyed without delay upon account deletion. However, if retention is required under applicable laws, the information is stored for the period prescribed by such laws.

## 4. Provision of Personal Information to Third Parties

The Site does not provide personal information to third parties without the user's consent. However, exceptions are made in the following cases:

- When required by law
- When the user has given prior consent

## 5. Outsourcing of Personal Information Processing

The Site may outsource personal information processing for the purpose of providing the Service as follows:

- **Hosting service**: Cloud service providers for service infrastructure operation

## 6. Use of Cookies

The Site uses cookies to maintain login sessions. Users may refuse or delete cookies through web browser settings, in which case some features such as login may be restricted.

## 7. User Rights

Users may exercise the following rights at any time:

- Request to access, correct, or delete personal information
- Request to suspend the processing of personal information
- Delete personal information through account deletion

## 8. Inquiries Regarding Personal Information

Inquiries regarding this Privacy Policy may be submitted via the email below:

- Email: support@working.cv

## 9. Changes to the Privacy Policy

This Privacy Policy may be amended in accordance with changes in applicable laws or service configuration, and any changes will be announced through the Site.

## 10. Effective Date

- This Privacy Policy shall take effect on August 3, 2026.
`;
