CC      = gcc
CFLAGS  = -Wall -Wextra -std=c11 -O2
TARGET  = bank
SRC     = bank.c

all: $(TARGET)

$(TARGET): $(SRC)
	$(CC) $(CFLAGS) -o $(TARGET) $(SRC)

clean:
	rm -f $(TARGET) accounts.dat transactions.dat

.PHONY: all clean
