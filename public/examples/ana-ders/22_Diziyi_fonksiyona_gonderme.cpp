#include <iostream>
using namespace std;

int diziTopla(int d[], int boyut)
{
    int t = 0;
    for (int i = 0; i < boyut; i++)
    {
        t = t + d[i];
    }
    return t;
}

int main()
{
    int notlar[5] = {60, 75, 80, 45, 90};
    int s = diziTopla(notlar, 5);
    cout << s << endl;
    return 0;
}
