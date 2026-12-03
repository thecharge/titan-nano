import json


def luminance(color):
    channels = [int(color[index:index + 2], 16) / 255 for index in (1, 3, 5)]
    linear = [value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in channels]
    return sum(value * weight for value, weight in zip(linear, (0.2126, 0.7152, 0.0722)))


def contrast(foreground, background):
    brighter, darker = sorted((luminance(foreground), luminance(background)), reverse=True)
    return (brighter + 0.05) / (darker + 0.05)


pairs = {
    "charcoal_on_light_grey": ("#2b2b2b", "#f3f5f6"),
    "light_grey_on_charcoal": ("#f3f5f6", "#2b2b2b"),
    "charcoal_on_orange": ("#2b2b2b", "#f8bb5c"),
    "accent_text_on_light_grey": ("#805000", "#f3f5f6"),
    "orange_on_charcoal": ("#f8bb5c", "#2b2b2b"),
    "orange_on_light_grey": ("#f8bb5c", "#f3f5f6"),
}
ratios = {label: contrast(*pair) for label, pair in pairs.items()}
for label, ratio in ratios.items():
    if label == "orange_on_light_grey":
        assert ratio < 4.5
    else:
        assert ratio >= 4.5
print(json.dumps(ratios, indent=2, sort_keys=True))
