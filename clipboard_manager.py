import sys
import sqlite3
from datetime import datetime
from PyQt6.QtWidgets import (QApplication, QMainWindow, QWidget, QVBoxLayout,
                           QListWidget, QPushButton, QLabel, QHBoxLayout,
                           QListWidgetItem, QDialog, QTextEdit)
from PyQt6.QtCore import Qt, QTimer
from PyQt6.QtGui import QClipboard

class ContentViewDialog(QDialog):
    def __init__(self, content, parent=None):
        super().__init__(parent)
        self.setWindowTitle('内容详情')
        self.setGeometry(200, 200, 400, 300)
        self.setModal(True)  # 设置为模态窗口
        
        layout = QVBoxLayout(self)
        
        # 添加文本编辑框
        text_edit = QTextEdit()
        text_edit.setPlainText(content)
        text_edit.setReadOnly(True)
        layout.addWidget(text_edit)
        
        # 添加关闭按钮
        close_button = QPushButton('关闭')
        close_button.clicked.connect(self.close)
        layout.addWidget(close_button)

class ClipboardListItem(QWidget):
    def __init__(self, content, timestamp, parent=None):
        super().__init__(parent)
        self.content = content  # 存储内容
        layout = QVBoxLayout(self)
        layout.setContentsMargins(5, 5, 5, 5)
        
        # 格式化时间
        formatted_time = datetime.strptime(timestamp, '%Y-%m-%d %H:%M:%S').strftime('%Y年%m月%d日 %H:%M:%S')
        time_label = QLabel(formatted_time)
        layout.addWidget(time_label)
        
        # 内容预览（前10个字符）
        preview = content[:10] + '...' if len(content) > 10 else content
        content_label = QLabel(preview)
        
        # 添加水平布局来放置预览和查看按钮
        content_layout = QHBoxLayout()
        content_layout.addWidget(content_label)
        
        view_button = QPushButton('查看')
        view_button.setFixedWidth(60)
        view_button.clicked.connect(self.show_content_dialog)
        content_layout.addWidget(view_button)
        
        layout.addLayout(content_layout)
    
    def show_content_dialog(self):
        # 获取主窗口作为父对象
        main_window = self.window()
        dialog = ContentViewDialog(self.content, main_window)
        dialog.exec()

class ClipboardManager(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle('智能剪贴板管理器')
        self.setGeometry(100, 100, 800, 600)
        
        # 初始化数据库
        self.init_database()
        
        # 初始化UI
        self.init_ui()
        
        # 设置剪贴板监听
        self.clipboard = QApplication.clipboard()
        self.clipboard.dataChanged.connect(self.on_clipboard_change)
        
        # 定时刷新显示
        self.timer = QTimer()
        self.timer.timeout.connect(self.update_history_display)
        self.timer.start(1000)  # 每秒更新一次
        
    def init_database(self):
        self.conn = sqlite3.connect('clipboard_history.db')
        self.cursor = self.conn.cursor()
        self.cursor.execute('''
            CREATE TABLE IF NOT EXISTS clipboard_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                content TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                category TEXT
            )
        ''')
        self.conn.commit()
    
    def init_ui(self):
        # 创建主窗口部件
        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        layout = QVBoxLayout(central_widget)
        
        # 添加标题
        title = QLabel('剪贴板历史记录')
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        layout.addWidget(title)
        
        # 添加历史记录列表
        self.history_list = QListWidget()
        layout.addWidget(self.history_list)
        
        # 添加按钮区域
        button_layout = QHBoxLayout()
        clear_button = QPushButton('清空历史')
        clear_button.clicked.connect(self.clear_history)
        sync_button = QPushButton('同步')
        sync_button.clicked.connect(self.sync_data)
        button_layout.addWidget(clear_button)
        button_layout.addWidget(sync_button)
        layout.addLayout(button_layout)
    
    def on_clipboard_change(self):
        text = self.clipboard.text()
        if text and text.strip():
            # 存储新的剪贴板内容
            self.cursor.execute(
                'INSERT INTO clipboard_history (content) VALUES (?)',
                (text,)
            )
            self.conn.commit()
            self.update_history_display()
    
    def update_history_display(self):
        self.history_list.clear()
        self.cursor.execute(
            'SELECT content, timestamp FROM clipboard_history ORDER BY timestamp DESC'
        )
        for content, timestamp in self.cursor.fetchall():
            item = QListWidgetItem()
            item_widget = ClipboardListItem(content, timestamp)
            item.setSizeHint(item_widget.sizeHint())
            self.history_list.addItem(item)
            self.history_list.setItemWidget(item, item_widget)
    
    def clear_history(self):
        self.cursor.execute('DELETE FROM clipboard_history')
        self.conn.commit()
        self.update_history_display()
    
    def sync_data(self):
        # TODO: 实现多设备同步功能
        pass
    
    def closeEvent(self, event):
        self.conn.close()
        event.accept()

if __name__ == '__main__':
    app = QApplication(sys.argv)
    window = ClipboardManager()
    window.show()
    sys.exit(app.exec())