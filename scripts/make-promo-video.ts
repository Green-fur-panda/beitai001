import { VideoEditClient, Config } from 'coze-coding-dev-sdk';

const CONCAT_URL = 'https://coze-coding-project.tos.coze.site/coze_storage_7648552718323253300/concat-video.mp4?sign=1780912516-0f7b75d034-0-14574c74dab524785bf52de68b62f97ae34031b3829e1b57b28a1d02f92456f4';

async function main() {
  const config = new Config();
  const client = new VideoEditClient(config);

  console.log('Adding subtitles to concatenated video...');

  const subtitleConfig = {
    font_pos_config: {
      pos_x: '0',
      pos_y: '78%',
      width: '100%',
      height: '12%',
    },
    font_size: 42,
    font_color: '#F5A623FF', // 琥珀金色
    font_type: '1525745',
    background_color: '#0F0F11CC', // 深灰黑半透明
    background_border_width: 0,
    border_width: 0,
    border_color: '#00000000',
  };

  const textList = [
    // Scene 1: 开场引子 (0-5s)
    { start_time: 0.0, end_time: 2.5, text: '聊着聊着就忘了她说的星座' },
    { start_time: 2.5, end_time: 5.0, text: '把两个人的事搞混 社死现场' },

    // Scene 2: 产品展示 (5-10s)
    { start_time: 5.0, end_time: 7.5, text: '舔狗辅助器 约会情报管理系统' },
    { start_time: 7.5, end_time: 10.0, text: '基础信息 话题 每日追踪 自动评分' },

    // Scene 3: 金句收尾 (10-15s)
    { start_time: 10.0, end_time: 12.5, text: '舔一个人 你是备胎' },
    { start_time: 12.5, end_time: 15.0, text: '舔二十个人 他们每个人都是备胎' },
  ];

  const finalResult = await client.addSubtitles(CONCAT_URL, subtitleConfig, {
    textList,
  });

  console.log('\nFinal video with subtitles:', finalResult.url);
  console.log('Duration:', finalResult.video_meta?.duration, 's');
  console.log('\nDone!');
}

main().catch(console.error);
