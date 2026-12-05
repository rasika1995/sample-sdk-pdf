# Sample documents for the PDF POC

All content is fictional dummy data, safe to use with the free/trial SDK plan.

| File | What it tests | Password |
|---|---|---|
| `01-contract-confidential.pdf` | 2-page contract: text selection, search, highlight, text editing, table, signature lines | none |
| `02-contract-password-protected.pdf` | Same contract, AES-256 encrypted: password prompt / `InvalidPasswordError` handling | `Secret@123` |
| `03-onboarding-form.pdf` | Fillable form: 7 text fields (incl. multiline), dropdown, radio group, 2 checkboxes, signature box | none |
| `04-onboarding-form-password-protected.pdf` | Same form, AES-256 encrypted | `Secret@123` |

Owner (permissions) password for the encrypted files: `Owner@123`.

Regenerate with:

```
pip install reportlab pypdf cryptography
python generate_samples.py .
```
