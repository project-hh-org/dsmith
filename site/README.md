# dsmith.project-hh.com

The landing page for dsmith. Everything in `public/` is served from the S3 bucket
`dsmith.project-hh.com` (ap-northeast-2) through CloudFront.

## Edit and publish

1. Edit `src/index.html` (body, styles, script). It holds both languages side by side as
   `lang="en"` and `lang="ko"` elements. Never edit `public/index.html` or `public/ko.html`:
   they are generated. Edit `llms.txt`, `robots.txt`, `sitemap.xml`, `404.html` and
   `privacy.html` directly in `public/`.
2. Run `python3 site/build.py`. It writes `public/index.html` (English only) and
   `public/ko.html` (Korean only) with their `<head>` (meta tags, hreflang, JSON-LD).
   The FAQ text for JSON-LD lives in `build.py`; keep it in sync with the page.
3. Commit and merge to `main`. The [Deploy site](../.github/workflows/deploy-site.yml)
   workflow uploads `public/` to S3 and invalidates `/*` on CloudFront.
   You can also run it by hand from the Actions tab (`workflow_dispatch`).

The workflow runs `build.py` again before uploading, so a forgotten step 2 still ships
up-to-date pages (it prints a warning).

Uploads set the content type per extension (`.txt` as `text/plain; charset=utf-8`,
`.xml` as `application/xml`). It never deletes objects in the bucket. To remove a page,
delete it from the bucket by hand as well. A new file extension needs an upload rule in
the workflow; the workflow fails until it has one.

## One-time AWS and GitHub setup

The workflow signs in to AWS with GitHub OIDC. No access keys are stored in GitHub.

### 1. OIDC identity provider (once per AWS account)

IAM → Identity providers → Add provider → OpenID Connect:

- Provider URL: `https://token.actions.githubusercontent.com`
- Audience: `sts.amazonaws.com`

Skip this if the account already has it.

### 2. IAM role `dsmith-site-deploy`

Trust policy (replace `<ACCOUNT_ID>`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:project-hh-org/dsmith:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

Only workflow runs on the `main` branch of this repository can assume the role.

Permissions policy (inline; replace `<ACCOUNT_ID>` and `<DISTRIBUTION_ID>`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "UploadSite",
      "Effect": "Allow",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::dsmith.project-hh.com/*"
    },
    {
      "Sid": "InvalidateCdn",
      "Effect": "Allow",
      "Action": ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
      "Resource": "arn:aws:cloudfront::<ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>"
    }
  ]
}
```

### 3. GitHub repository variables

Settings → Secrets and variables → Actions → **Variables** tab:

| Name | Value |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | `arn:aws:iam::<ACCOUNT_ID>:role/dsmith-site-deploy` |
| `CLOUDFRONT_DISTRIBUTION_ID` | The distribution ID, for example `E1ABCDEF234567` |

Neither value is a secret: the role can only be assumed from this repository's `main` branch.

### 4. CloudFront error page

The bucket answers 403 for a missing key, so an unknown URL returns an XML error page.
CloudFront → the distribution → Error pages → Create custom error response:

- HTTP error code: `403: Forbidden`
- Customize error response: Yes
- Response page path: `/404.html`
- HTTP response code: `404: Not Found`

Check it with `curl -I https://dsmith.project-hh.com/nope`. It should return 404.
