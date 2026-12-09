# Deployment Validation

Validation performed on 2026-12-09.

## Public endpoints

- Application: `https://20.219.169.253/`
- Health check: `https://20.219.169.253/health`
- Product API: `https://20.219.169.253/api/products`

## Results

The health endpoint returned HTTP 200 and identified instance
`vmsst8177000000`.

The product API returned HTTP 200 and five products from Azure SQL:

1. Laptop
2. Wireless Mouse
3. Mechanical Keyboard
4. Monitor
5. Headphones

A second VMSS instance was identified by the API response,
confirming that application requests were served across scale-set instances.
