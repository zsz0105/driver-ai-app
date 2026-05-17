from PIL import Image, ImageDraw, ImageFont
import math

def create_icon(size, output_path):
    # 创建渐变背景
    img = Image.new('RGB', (size, size), color='#6c5ce7')
    draw = ImageDraw.Draw(img)
    
    # 绘制渐变背景 (简化版：纯色+圆角效果通过遮罩实现)
    # 实际用纯色+装饰元素
    
    # 绘制圆形背景
    margin = int(size * 0.05)
    draw.ellipse([margin, margin, size-margin, size-margin], fill='#6c5ce7')
    
    # 尝试加载字体
    try:
        font_size = int(size * 0.5)
        font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", font_size)
    except:
        font = ImageFont.load_default()
    
    # 绘制文字 "驾" (代驾的驾)
    text = "驾"
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    x = (size - text_width) // 2
    y = (size - text_height) // 2 - int(size * 0.05)
    
    draw.text((x, y), text, fill='white', font=font)
    
    # 保存
    img.save(output_path)
    print(f"已生成: {output_path}")

create_icon(192, r"e:\work buddy\2026.4.23\代驾AI管家\icon-192.png")
create_icon(512, r"e:\work buddy\2026.4.23\代驾AI管家\icon-512.png")
print("图标生成完成!")
