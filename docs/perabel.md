# Perabel 게임 서버 연동

지원 게임: 오목, 바둑, 장기, 체스, 오셀로. 각 게임은 2인 대국이며 관전과 방장 관리를 지원한다.

방 생성/선택은 gameType을 통해 이루어진다. 대기실 좌석은 기존 gomokuSeats 필드(두 자리, 빈 자리는 null)를 공통으로 사용한다. room:seat로 좌석 이동, room:role로 참가/관전 전환을 요청한다. 방장만 이미 찬 두 좌석을 교환할 수 있다. 서버 응답이 최종 상태다.

오목은 gomoku:move, 나머지 게임은 board:move로 착수한다. game:start로 시작하고 game:return으로 종료 후 복귀한다.
