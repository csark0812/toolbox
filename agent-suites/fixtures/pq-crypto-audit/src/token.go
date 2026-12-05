package token

import (
	"crypto/ecdsa"

	"github.com/golang-jwt/jwt/v5"
)

// Sign issues a session token with the service key (ES256).
func Sign(key *ecdsa.PrivateKey, claims jwt.MapClaims) (string, error) {
	return jwt.NewWithClaims(jwt.SigningMethodES256, claims).SignedString(key)
}
