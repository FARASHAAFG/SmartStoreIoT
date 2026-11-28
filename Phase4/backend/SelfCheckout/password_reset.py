import sqlite3
from werkzeug.security import generate_password_hash
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

# Move from SelfCheckout -> backend -> Phase4
PROJECT_DIR = BASE_DIR.parent.parent

DATABASE_PATH = PROJECT_DIR / "database" / "smartstore.db"

print("Database path:", DATABASE_PATH)
print("Database exists:", DATABASE_PATH.exists())

# Choose the account and new password
email = ""
new_password = ""

# Generate a secure password hash
password_hash = generate_password_hash(new_password)

# Connect to the database
connection = sqlite3.connect(DATABASE_PATH)

try:
    cursor = connection.cursor()

    cursor.execute(
        """
        UPDATE users
        SET password_hash = ?
        WHERE email = ?
        """,
        (password_hash, email)
    )

    if cursor.rowcount == 0:
        print("User not found.")
    else:
        connection.commit()
        print("Password updated successfully.")

finally:
    connection.close()