"""Baseline: the five tables that existed before Alembic was introduced.

Each table is created ONLY IF it does not already exist, so:
  * an existing database (created earlier by Base.metadata.create_all) is left untouched and simply gets stamped, and
  * a brand-new database gets the same schema.
No existing table, column or row is modified or dropped.

Revision ID: 0001_baseline
Revises:
"""
from alembic import op
import sqlalchemy as sa

revision = "0001_baseline"
down_revision = None
branch_labels = None
depends_on = None


def _missing(name: str) -> bool:
    return not sa.inspect(op.get_bind()).has_table(name)


def upgrade() -> None:
    if _missing("users"):
        op.create_table(
            "users",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("name", sa.String(120), nullable=False),
            sa.Column("email", sa.String(255), nullable=False),
            sa.Column("password_hash", sa.String(255), nullable=False),
            sa.Column("avatar", sa.String(500), nullable=False, server_default=""),
            sa.Column("bio", sa.Text, nullable=False, server_default=""),
            sa.Column("skills", sa.JSON, nullable=False),
            sa.Column("interests", sa.JSON, nullable=False),
            sa.Column("languages", sa.JSON, nullable=False),
            sa.Column("area", sa.String(200), nullable=False, server_default=""),
            sa.Column("latitude", sa.Float, nullable=True),
            sa.Column("longitude", sa.Float, nullable=True),
            sa.Column("service_radius", sa.Integer, nullable=False, server_default="5"),
            sa.Column("availability", sa.JSON, nullable=False),
            sa.Column("rating", sa.Float, nullable=False, server_default="5"),
            sa.Column("credits", sa.Integer, nullable=False, server_default="20"),
            sa.Column("trust_score", sa.Integer, nullable=False, server_default="50"),
            sa.Column("completed_tasks", sa.Integer, nullable=False, server_default="0"),
            sa.Column("hours_contributed", sa.Float, nullable=False, server_default="0"),
            sa.Column("impact_score", sa.Integer, nullable=False, server_default="0"),
            sa.Column("verification_status", sa.String(20), nullable=False, server_default="email"),
            sa.Column("badges", sa.JSON, nullable=False),
            sa.Column("achievements", sa.JSON, nullable=False),
            sa.Column("joined_at", sa.DateTime, nullable=False, server_default=sa.func.current_timestamp()),
        )
        op.create_index("ix_users_email", "users", ["email"], unique=True)

    if _missing("help_requests"):
        op.create_table(
            "help_requests",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("author_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("helper_id", sa.Integer, sa.ForeignKey("users.id"), nullable=True),
            sa.Column("title", sa.String(200), nullable=False),
            sa.Column("description", sa.Text, nullable=False, server_default=""),
            sa.Column("category", sa.String(60), nullable=False, server_default="Other"),
            sa.Column("required_skill", sa.String(80), nullable=False, server_default=""),
            sa.Column("estimated_hours", sa.Float, nullable=False, server_default="1"),
            sa.Column("latitude", sa.Float, nullable=False),
            sa.Column("longitude", sa.Float, nullable=False),
            sa.Column("radius_km", sa.Integer, nullable=False, server_default="5"),
            sa.Column("preferred_time", sa.String(80), nullable=False, server_default=""),
            sa.Column("privacy", sa.String(20), nullable=False, server_default="public"),
            sa.Column("status", sa.String(20), nullable=False, server_default="open"),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=sa.func.current_timestamp()),
        )
        op.create_index("ix_help_requests_author_id", "help_requests", ["author_id"])
        op.create_index("ix_help_requests_category", "help_requests", ["category"])
        op.create_index("ix_help_requests_status", "help_requests", ["status"])

    if _missing("transactions"):
        op.create_table(
            "transactions",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("request_id", sa.Integer, sa.ForeignKey("help_requests.id"), nullable=True),
            sa.Column("label", sa.String(200), nullable=False),
            sa.Column("amount", sa.Integer, nullable=False),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=sa.func.current_timestamp()),
        )
        op.create_index("ix_transactions_user_id", "transactions", ["user_id"])

    if _missing("reviews"):
        op.create_table(
            "reviews",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("reviewer_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("reviewee_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("request_id", sa.Integer, sa.ForeignKey("help_requests.id"), nullable=True),
            sa.Column("rating", sa.Integer, nullable=False),
            sa.Column("text", sa.Text, nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=sa.func.current_timestamp()),
        )
        op.create_index("ix_reviews_reviewee_id", "reviews", ["reviewee_id"])

    if _missing("messages"):
        op.create_table(
            "messages",
            sa.Column("id", sa.Integer, primary_key=True),
            sa.Column("request_id", sa.Integer, sa.ForeignKey("help_requests.id"), nullable=False),
            sa.Column("sender_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
            sa.Column("body", sa.Text, nullable=False),
            sa.Column("created_at", sa.DateTime, nullable=False, server_default=sa.func.current_timestamp()),
        )
        op.create_index("ix_messages_request_id", "messages", ["request_id"])


def downgrade() -> None:
    # Deliberately a no-op: the baseline tables hold the community's real data. Never drop them automatically.
    pass
