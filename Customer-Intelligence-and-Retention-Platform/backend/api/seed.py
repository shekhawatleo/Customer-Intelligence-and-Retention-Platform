"""Create the demo accounts manually."""

import asyncio

from db import close_client, get_db
from main import seed_demo_users


async def main():
    try:
        users = get_db().users
        await users.create_index("email", unique=True)
        created = await seed_demo_users(users)
        print(f"Demo accounts created: {created}")
    finally:
        close_client()


if __name__ == "__main__":
    asyncio.run(main())
