"""Apply after loading the generated script so story rebuilds preserve game balance."""


def tune_dialogue(story):
    nodes = story['nodes']
    story['endThresholds'] = {'good': 74, 'mid': 49}
    # Index order in the script, before choiceOrder shuffles the buttons.
    rules = {
        'hello': (2, 1, 0),
        'd1_pick': (0, 1, 2),
        'shopB_q': (2, 1, -1),
        'station_q': (4, 0, -2),
        'harbour_q': (4, 2, -1),
        'wh3_q': (4, 2, 0),
        'light_q': (4, 2, 0),
        'ferris_q': (4, 2, -1),
        'r_d2_up': (4, 0, -1),
        'r_d2_core': (5, 0, -3),
        't3_cover_q': (4, 0, -1),
        'test3': (4, 2, -1),
        'test4': (4, 0, -2),
        't4_lobby_q': (4, 0, -2),
        'market_q': (4, 2, -2),
        'test5': (0, 5, -3),
        'test6': (4, 2, -2),
        't6_out': (4, 2, 0),
        'test7': (4, 0, -2),
        'test8': (4, 2, -2),
        'r_n_talk': (2, -1, 1),
    }
    assert set(rules) == {k for k, n in nodes.items() if len(n.get('choices', [])) == 3}
    for k, scores in rules.items():
        assert 1 <= sum(d > 0 for d in scores) <= 2
        nodes[k]['scored'] = True
        for c, delta in zip(nodes[k]['choices'], scores):
            c['delta'] = delta

    # Keep reactions consistent with the clue and retain the original branch IDs.
    def reply(k, index, label, response):
        c = nodes[k]['choices'][index]
        c['label'] = label
        nodes[c['next']]['text'] = response

    reply('d1_pick', 0, '“先赶去买相角贴吧，趁现在路上人少。”',
          '她点点头，又把便签翻过来，指了指最下面那行小字。')
    reply('d1_pick', 2, '“你带路吧。走慢点，我还想听听婆婆的事。”',
          '“那可得从我上小学讲起了。”她把便签折好，放慢脚步和你并肩走。')
    reply('station_q', 2, '“真上了车，看见沿途的风景就舍得了。”',
          '“可我每次上车，都会回头找站台上的人。”她的目光停在了车窗上。')
    reply('r_d2_up', 1, '“像地图。要不我把文具店给你标出来？”',
          '“文具店我认得。”她沿着玻璃上的倒影比画，“我是想看看你从前走的那条路。”')
    reply('r_d2_core', 1, '“好，我存两份，免得以后找不到。”',
          '“嗯，备份也好。”她没松开相机，“我是想问，等到冬天再看，你还会喜欢这张吗？”')
    reply('r_d2_core', 2, '“趁夕阳还在，咱们再拍一张更好的吧。”',
          '她轻轻按下镜头：“可我想留的就是这一张呀。”')
    nodes['t3_cover_q']['text'] = '澪拿起烫金写着「永远」的样册，手指却在另一本素白封面上试着写了几个字，又擦掉。“先起个名字，还是留着以后填？”'
    reply('test4', 2, '“我先去门口等你，找到了拍给我看。”',
          '“好。”她把刚给你腾出来的座位又放了回去，仰头去追最后几行字幕。')
    nodes['test5']['text'] += '她把手从封口缩了回来：“先陪我坐一会儿，好吗？”'
    reply('test5', 0, '“要不要把最担心的几件事列出来，一起想想办法？”',
          '“我列了好多遍啦。”她把信封压在掌心下，“现在只想安静一会儿。”')
    reply('test5', 2, '“趁汤还没上，拆开就不用一直猜了。”',
          '“再等一下。”她把信封收回包里，过了一会儿才重新拿出来。')
    reply('test7', 1, '“九月三号那班车，票已经买好了吗？”',
          '“买好了。”她看着你，“可我问的是你刚才在想什么呀。”')
    nodes['r_n_talk']['text'] = '她望着窗外的海：“到了外地，咱们怎么互寄照片？我想有个固定的盼头，又怕上课的时候老惦记手机。”'
    reply('r_n_talk', 1, '“看到好看的云就随手发，趁它还没散一起看。”',
          '“那我上课就得一直偷看手机了。”她摇摇头，“我可不想错过你的云。”')
    nodes['r_n_talk']['choices'][2]['label'] = '“每月底攒满一卷胶片，洗出来寄给对方。”'
