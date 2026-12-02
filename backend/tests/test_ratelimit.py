from app.core.ratelimit import RateLimiter


def test_blocks_after_limit_and_expires():
    now = [0.0]
    rl = RateLimiter(limit=3, window=60, clock=lambda: now[0])
    for _ in range(3):
        assert not rl.blocked("k")
        rl.hit("k")
    assert rl.blocked("k") and not rl.blocked("other")
    now[0] = 61
    assert not rl.blocked("k")


def test_reset_clears_key():
    rl = RateLimiter(limit=1, window=60)
    rl.hit("k")
    assert rl.blocked("k")
    rl.reset("k")
    assert not rl.blocked("k")


def test_chat_limiter_blocks_after_limit():
    from app.core.ratelimit import RateLimiter

    t = [0.0]
    lim = RateLimiter(limit=20, window=300, clock=lambda: t[0])
    for _ in range(20):
        assert not lim.blocked("7")
        lim.hit("7")
    assert lim.blocked("7") and not lim.blocked("8")
    t[0] = 301
    assert not lim.blocked("7")
