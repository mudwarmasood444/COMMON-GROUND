"""Phases 6-9: roles, LOLEX marketplace, Nellore Civic, notifications, audit log.

ADDITIVE ONLY:
  * users: two new columns with server defaults (existing rows become role='user', is_active=true)
  * new tables for notifications, audit logs, LOLEX and Civic
  * new indexes (lat/lng bounding-box lookups)
Every step checks whether it is already applied, so re-running or running over a partly migrated database is safe.
No existing table is dropped or recreated and no existing row is changed.

Rollback (`alembic downgrade 0001_baseline`) removes only what this revision added. It DELETES LOLEX / Civic / notification /
audit data created since, so take a backup first. Original community data (users, requests, wallet, messages) is untouched
apart from the two new users columns.

Revision ID: 0002_modules
Revises: 0001_baseline
"""
from alembic import op
import sqlalchemy as sa

revision = "0002_modules"
down_revision = "0001_baseline"
branch_labels = None
depends_on = None

NEW_TABLES = [  # drop order for downgrade (children first)
    "complaint_supports", "complaint_status_history", "complaint_images", "civic_complaints", "civic_contacts",
    "enquiries", "wishlist_items", "listing_images", "listings", "audit_logs", "notifications",
]


def _insp():
    return sa.inspect(op.get_bind())


def _has_table(n: str) -> bool:
    return _insp().has_table(n)


def _has_col(t: str, c: str) -> bool:
    return any(x["name"] == c for x in _insp().get_columns(t))


def _has_index(t: str, name: str) -> bool:
    return any(i["name"] == name for i in _insp().get_indexes(t))


def _index(name: str, table: str, cols: list[str], unique: bool = False) -> None:
    if not _has_index(table, name):
        op.create_index(name, table, cols, unique=unique)


NOW = sa.func.current_timestamp()


def upgrade() -> None:
    # ── users: role + is_active ──
    if not _has_col("users", "role"):
        op.add_column("users", sa.Column("role", sa.String(20), nullable=False, server_default="user"))
    if not _has_col("users", "is_active"):
        op.add_column("users", sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()))
    _index("ix_users_role", "users", ["role"])
    _index("ix_users_lat_lng", "users", ["latitude", "longitude"])
    _index("ix_help_requests_lat_lng", "help_requests", ["latitude", "longitude"])

    # ── notifications & audit ──
    if not _has_table("notifications"):
        op.create_table(
            "notifications",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("kind", sa.String(40), nullable=False),
            sa.Column("title", sa.String(200), nullable=False),
            sa.Column("body", sa.String(500), nullable=False, server_default=""),
            sa.Column("href", sa.String(200), nullable=False, server_default=""),
            sa.Column("read_at", sa.DateTime, nullable=True),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_notifications_user_id", "notifications", ["user_id"])
    _index("ix_notifications_created_at", "notifications", ["created_at"])
    _index("ix_notifications_user_read", "notifications", ["user_id", "read_at"])

    if not _has_table("audit_logs"):
        op.create_table(
            "audit_logs",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("actor_id", sa.Integer, sa.ForeignKey("users.id"), nullable=True),
            sa.Column("actor_label", sa.String(255), nullable=False, server_default=""),
            sa.Column("action", sa.String(80), nullable=False),
            sa.Column("target_type", sa.String(40), nullable=False, server_default=""),
            sa.Column("target_id", sa.String(40), nullable=False, server_default=""),
            sa.Column("detail", sa.JSON, nullable=False),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_audit_logs_actor_id", "audit_logs", ["actor_id"])
    _index("ix_audit_logs_action", "audit_logs", ["action"])
    _index("ix_audit_logs_created_at", "audit_logs", ["created_at"])

    # ── LOLEX ──
    if not _has_table("listings"):
        op.create_table(
            "listings",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("seller_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("category", sa.String(20), nullable=False),
            sa.Column("sub_type", sa.String(40), nullable=False, server_default=""),
            sa.Column("title", sa.String(160), nullable=False),
            sa.Column("description", sa.Text, nullable=False, server_default=""),
            sa.Column("price", sa.Integer, nullable=False),
            sa.Column("offer_type", sa.String(10), nullable=False, server_default="sale"),
            sa.Column("condition", sa.String(20), nullable=False, server_default="used"),
            sa.Column("brand", sa.String(80), nullable=False, server_default=""),
            sa.Column("year", sa.Integer, nullable=True),
            sa.Column("bedrooms", sa.Integer, nullable=True),
            sa.Column("location_text", sa.String(200), nullable=False, server_default=""),
            sa.Column("latitude", sa.Float, nullable=True),
            sa.Column("longitude", sa.Float, nullable=True),
            sa.Column("attributes", sa.JSON, nullable=False),
            sa.Column("status", sa.String(12), nullable=False, server_default="active"),
            sa.Column("moderation_reason", sa.String(300), nullable=False, server_default=""),
            sa.Column("is_demo", sa.Boolean, nullable=False, server_default=sa.false()),
            sa.Column("views", sa.Integer, nullable=False, server_default="0"),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
            sa.Column("updated_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    for name, cols in [("ix_listings_seller_id", ["seller_id"]), ("ix_listings_category", ["category"]), ("ix_listings_price", ["price"]),
                       ("ix_listings_status", ["status"]), ("ix_listings_created_at", ["created_at"]),
                       ("ix_listings_browse", ["status", "category", "created_at"])]:
        _index(name, "listings", cols)

    if not _has_table("listing_images"):
        op.create_table(
            "listing_images",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("listing_id", sa.Integer, sa.ForeignKey("listings.id", ondelete="CASCADE"), nullable=False),
            sa.Column("path", sa.String(300), nullable=False),
            sa.Column("position", sa.Integer, nullable=False, server_default="0"),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_listing_images_listing_id", "listing_images", ["listing_id"])

    if not _has_table("wishlist_items"):
        op.create_table(
            "wishlist_items",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("listing_id", sa.Integer, sa.ForeignKey("listings.id", ondelete="CASCADE"), nullable=False),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
            sa.UniqueConstraint("user_id", "listing_id", name="uq_wishlist_user_listing"),
        )
    _index("ix_wishlist_items_user_id", "wishlist_items", ["user_id"])
    _index("ix_wishlist_items_listing_id", "wishlist_items", ["listing_id"])

    if not _has_table("enquiries"):
        op.create_table(
            "enquiries",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("listing_id", sa.Integer, sa.ForeignKey("listings.id", ondelete="CASCADE"), nullable=False),
            sa.Column("buyer_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("message", sa.String(1000), nullable=False),
            sa.Column("status", sa.String(10), nullable=False, server_default="new"),
            sa.Column("seller_reply", sa.String(1000), nullable=False, server_default=""),
            sa.Column("replied_at", sa.DateTime, nullable=True),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_enquiries_listing_id", "enquiries", ["listing_id"])
    _index("ix_enquiries_buyer_id", "enquiries", ["buyer_id"])
    _index("ix_enquiries_created_at", "enquiries", ["created_at"])

    # ── Nellore Civic ──
    if not _has_table("civic_complaints"):
        op.create_table(
            "civic_complaints",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("reference", sa.String(24), nullable=False),
            sa.Column("reporter_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("category", sa.String(40), nullable=False),
            sa.Column("title", sa.String(160), nullable=False),
            sa.Column("description", sa.Text, nullable=False, server_default=""),
            sa.Column("address_text", sa.String(300), nullable=False, server_default=""),
            sa.Column("landmark", sa.String(200), nullable=False, server_default=""),
            sa.Column("ward", sa.String(80), nullable=False, server_default=""),
            sa.Column("latitude", sa.Float, nullable=True),
            sa.Column("longitude", sa.Float, nullable=True),
            sa.Column("gps_used", sa.Boolean, nullable=False, server_default=sa.false()),
            sa.Column("status", sa.String(16), nullable=False, server_default="submitted"),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
            sa.Column("updated_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_civic_complaints_reference", "civic_complaints", ["reference"], unique=True)
    for name, cols in [("ix_civic_complaints_reporter_id", ["reporter_id"]), ("ix_civic_complaints_category", ["category"]),
                       ("ix_civic_complaints_ward", ["ward"]), ("ix_civic_complaints_status", ["status"]),
                       ("ix_civic_complaints_created_at", ["created_at"]), ("ix_civic_lat_lng", ["latitude", "longitude"])]:
        _index(name, "civic_complaints", cols)

    if not _has_table("complaint_images"):
        op.create_table(
            "complaint_images",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("complaint_id", sa.Integer, sa.ForeignKey("civic_complaints.id", ondelete="CASCADE"), nullable=False),
            sa.Column("path", sa.String(300), nullable=False),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_complaint_images_complaint_id", "complaint_images", ["complaint_id"])

    if not _has_table("complaint_status_history"):
        op.create_table(
            "complaint_status_history",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("complaint_id", sa.Integer, sa.ForeignKey("civic_complaints.id", ondelete="CASCADE"), nullable=False),
            sa.Column("status", sa.String(16), nullable=False),
            sa.Column("note", sa.String(500), nullable=False, server_default=""),
            sa.Column("changed_by", sa.Integer, sa.ForeignKey("users.id"), nullable=True),
            sa.Column("by_staff", sa.Boolean, nullable=False, server_default=sa.false()),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )
    _index("ix_complaint_status_history_complaint_id", "complaint_status_history", ["complaint_id"])

    if not _has_table("complaint_supports"):
        op.create_table(
            "complaint_supports",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("complaint_id", sa.Integer, sa.ForeignKey("civic_complaints.id", ondelete="CASCADE"), nullable=False),
            sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
            sa.UniqueConstraint("complaint_id", "user_id", name="uq_support_complaint_user"),
        )
    _index("ix_complaint_supports_complaint_id", "complaint_supports", ["complaint_id"])
    _index("ix_complaint_supports_user_id", "complaint_supports", ["user_id"])

    if not _has_table("civic_contacts"):
        op.create_table(
            "civic_contacts",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("department", sa.String(160), nullable=False),
            sa.Column("role_title", sa.String(160), nullable=False, server_default=""),
            sa.Column("phone", sa.String(40), nullable=False, server_default=""),
            sa.Column("email", sa.String(160), nullable=False, server_default=""),
            sa.Column("address", sa.String(300), nullable=False, server_default=""),
            sa.Column("source_url", sa.String(300), nullable=False, server_default=""),
            sa.Column("verified_at", sa.DateTime, nullable=True),
            sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=NOW),
        )


def downgrade() -> None:
    for t in NEW_TABLES:
        if _has_table(t):
            op.drop_table(t)
    for name, table in [("ix_help_requests_lat_lng", "help_requests"), ("ix_users_lat_lng", "users"), ("ix_users_role", "users")]:
        if _has_index(table, name):
            op.drop_index(name, table_name=table)
    with op.batch_alter_table("users") as batch:
        if _has_col("users", "is_active"):
            batch.drop_column("is_active")
        if _has_col("users", "role"):
            batch.drop_column("role")
