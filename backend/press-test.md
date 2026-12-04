# 压测
```bash
PS C:\Users\jybsj> npm install -g autocannon
PS C:\Users\jybsj> autocannon -c 10 -d 10 http://localhost:3001/rest/query/result/1167
```
Running 10s test @ http://localhost:3001/rest/query/result/1167
10 connections


┌─────────┬──────┬──────┬───────┬──────┬─────────┬─────────┬───────┐
│ Stat    │ 2.5% │ 50%  │ 97.5% │ 99%  │ Avg     │ Stdev   │ Max   │
├─────────┼──────┼──────┼───────┼──────┼─────────┼─────────┼───────┤
│ Latency │ 0 ms │ 0 ms │ 0 ms  │ 0 ms │ 0.01 ms │ 0.12 ms │ 13 ms │
└─────────┴──────┴──────┴───────┴──────┴─────────┴─────────┴───────┘
┌───────────┬─────────┬─────────┬─────────┬─────────┬───────────┬──────────┬─────────┐
│ Stat      │ 1%      │ 2.5%    │ 50%     │ 97.5%   │ Avg       │ Stdev    │ Min     │
├───────────┼─────────┼─────────┼─────────┼─────────┼───────────┼──────────┼─────────┤
│ Req/Sec   │ 23,967  │ 23,967  │ 28,655  │ 29,983  │ 28,409.46 │ 1,560.04 │ 23,959  │
├───────────┼─────────┼─────────┼─────────┼─────────┼───────────┼──────────┼─────────┤
│ Bytes/Sec │ 16.3 MB │ 16.3 MB │ 19.5 MB │ 20.4 MB │ 19.3 MB   │ 1.06 MB  │ 16.3 MB │
└───────────┴─────────┴─────────┴─────────┴─────────┴───────────┴──────────┴─────────┘

Req/Bytes counts sampled once per second.
  of samples: 11
313k requests in 11.03s, 212 MB read

# 内存泄漏排查
```bash
node --inspect --expose-gc server.js
# 打开 Chrome chrome://inspect 连接，进入 Memory 面板。
```

# CPU 分析与火焰图
```bash
node --prof server.js
# 压测结束后 Ctrl+C 退出，生成 isolate-XXXXX-v8.log
node --prof-process isolate-*.log > processed.txt
```