"""Constants for Home in Motion."""

DOMAIN = "home_in_motion"
PANEL_URL = "home-in-motion"
STATIC_URL = "/home_in_motion_static"
STORAGE_VERSION = 1
STORAGE_PLAN = f"{DOMAIN}.plan"
STORAGE_IMAGES = f"{DOMAIN}.images"
SIGNAL_UPDATED = f"{DOMAIN}_updated"

# A plan is a small JSON document; images are resized in the browser first.
MAX_PLAN_BYTES = 1_000_000
MAX_IMAGE_BYTES = 2_500_000
