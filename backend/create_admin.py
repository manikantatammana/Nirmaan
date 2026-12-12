
from getpass import getpass
from pymysql.err import IntegrityError

from app.database import get_db
from app.core.security import hash_password


def create_admin():
    name = input("Enter administrator name: ").strip()
    username = input("Enter administrator username: ").strip()
    password = getpass("Enter administrator password: ")
    confirm_password = getpass("Confirm administrator password: ")

    if not name or len(name) > 100:
        print("Enter a valid administrator name.")
        return

    if not 3 <= len(username) <= 100:
        print("Username must contain 3 to 100 characters.")
        return

    if not 12 <= len(password) <= 128:
        print("Password must contain 12 to 128 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    try:
        with get_db() as db:
            with db.cursor() as cursor:
                cursor.execute(
                    """
                    INSERT INTO users
                    (name, username, password_hash, role, is_active)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (
                        name,
                        username,
                        hash_password(password),
                        "admin",
                        True
                    )
                )

            db.commit()

        print("Administrator account created successfully!")

    except IntegrityError:
        print("Unable to create account. Username may already exist.")


if __name__ == "__main__":
    create_admin()
