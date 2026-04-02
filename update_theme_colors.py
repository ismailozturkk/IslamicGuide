import re
import sys

files = [
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\screens\Main\ZekatFitreScreen\ZekatFitreScreen.tsx",
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\screens\Main\IslamicInformation\IslamicInformation.tsx",
]

replacements = {
    r'"#0F172A"': "theme.ui.level1",
    r"'#0F172A'": "theme.ui.level1",
    r'"#1E293B"': "theme.ui.level2",
    r"'#1E293B'": "theme.ui.level2",
    r'"#3B82F6"': "theme.accent",
    r"'#3B82F6'": "theme.accent",
    r'"#10B981"': "theme.success",
    r"'#10B981'": "theme.success",
    r'"#EF4444"': "theme.error",
    r"'#EF4444'": "theme.error",
    r'"#F59E0B"': "theme.warning",
    r"'#F59E0B'": "theme.warning",
    r'"#94A3B8"': "theme.text.level3",
    r"'#94A3B8'": "theme.text.level3",
    r'"#64748B"': "theme.text.level4",
    r"'#64748B'": "theme.text.level4",
    r'"#334155"': "theme.ui.level4",
    r"'#334155'": "theme.ui.level4",
    r'"#CBD5E1"': "theme.text.level2",
    r"'#CBD5E1'": "theme.text.level2",
    r'"#FFF"': "theme.text.level1",
    r"'#FFF'": "theme.text.level1",
    r'"#ffffffff"': "theme.text.level1",
    r"'#ffffff'": "theme.text.level1",
    r'"#ffffff"': "theme.text.level1",
    r'"rgba\(59, 130, 246, 0.1\)"': "`${theme.accent}1A`",
    r'"rgba\(59, 130, 246, 0.3\)"': "`${theme.accent}4D`",
    r'"rgba\(59, 246, 106, 0.1\)"': "`${theme.success}1A`",
    r'"rgba\(59, 246, 106, 0.3\)"': "`${theme.success}4D`",
    r'"rgba\(16, 185, 129, 0.1\)"': "`${theme.success}1A`",
    r'"rgba\(0,0,0,0.5\)"': "theme.glass",
    r'"#1e293b6c"': "theme.glass",
    # Islamic info specific ones
    r'"#f3af55ff"': "theme.warning",
    r'"#2c3d57ff"': "theme.ui.level2",
    r'"#41ffc0c5"': "theme.success",
    r'"#5e4322ff"': "theme.ui.level4",
}

for filepath in files:
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()

        for pattern, replacement in replacements.items():
            content = re.sub(pattern, replacement, content, flags=re.IGNORECASE)

        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Processed {filepath}")
    except Exception as e:
        print(f"Failed {filepath}: {e}")
