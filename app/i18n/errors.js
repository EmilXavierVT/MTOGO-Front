const keys = {
  CONNECTION_FAILED: "errors.connectionFailed", SIGN_IN_REQUIRED: "errors.signInRequired",
  INVALID_CREDENTIALS: "errors.invalidCredentials", ACCOUNT_EXISTS: "errors.accountExists",
  INVALID_REQUEST: "errors.invalidRequest", ACCESS_DENIED: "errors.accessDenied",
  NOT_FOUND: "errors.notFound", CONFLICT: "errors.conflict", PAYMENT_DECLINED: "checkout.declined",
  ORDER_ASSIGNED: "errors.orderAssigned", ACTIVE_DELIVERY: "errors.activeDelivery", NOT_READY: "errors.notReady",
  MENU_REQUIRED: "errors.menuRequired",
  ADDRESS_INVALID: "address.invalid", ADDRESS_LOOKUP_UNAVAILABLE: "address.lookupUnavailable",
};
export function errorKey(error, fallback = "errors.general") {
  return keys[error?.code] || ({401: "errors.signInRequired", 403: "errors.accessDenied"})[error?.status] || fallback;
}
